<script lang="ts">
	import { onMount } from "svelte";
	import { resolve } from "$app/paths";
	import { goto } from "$app/navigation";
	import { getTitle } from "$lib/utils/getTtile";
	import { ApiError } from "$lib/api/api";
	import { salesConfiguration, loadOrder, money, startPayment, trustedPaymentUrl, type OrderStatus } from "$lib/api/sales";
	import { checkoutError, onCheckoutVisibility } from "$lib/checkout/browser";
	import "$lib/checkout/actions.css";
	import {
		attachOrder,
		canStartNewOrder,
		CheckoutStorageError,
		clearSession,
		readSession,
		type CheckoutSession,
	} from "$lib/checkout/session";

	const { config } = salesConfiguration;
	let session = $state<CheckoutSession | null>(null);
	let loading = $state(true);
	let checking = $state(false);
	let paying = $state(false);
	let statusError = $state("");
	let actionError = $state("");
	let storageError = $state("");
	let message = $state("");
	let pollCount = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let controller: AbortController | null = null;
	const order = $derived(session?.order ?? null);
	const storageBlocked = $derived(!!storageError);
	const error = $derived(storageError || actionError || statusError);
	const bankPending = $derived(
		order &&
			!order.attentionCode &&
			!["paid", "closed", "manual_review"].includes(order.paymentState) &&
			order.fulfillmentState === "pending",
	);
	const canPay = $derived(bankPending && order?.reservationState === "held");
	const canPoll = $derived(
		order && !canStartNewOrder(order) && order.fulfillmentState !== "manual_review" && order.paymentState !== "manual_review",
	);
	const supportEmail = config?.supportEmail ?? "";

	onMount(() => {
		controller = new AbortController();
		// Bank query parameters are neither payment proof nor guest credentials.
		if (location.search || location.hash) history.replaceState(history.state, "", location.pathname);
		try {
			if (config) session = readSession(sessionStorage, config);
		} catch {
			storageError = new CheckoutStorageError().message;
		}
		loading = false;
		if (order) void refresh();
		const stopWatching = onCheckoutVisibility(
			() => {
				if (canPoll && pollCount < 60) void refresh();
			},
			() => clearTimeout(timer),
		);
		return () => {
			controller?.abort();
			clearTimeout(timer);
			stopWatching();
		};
	});

	function showError(err: unknown, origin: "action" | "status" = "action") {
		const failure = checkoutError(err, "Не удалось проверить заказ. Попробуйте ещё раз.");
		if (!failure) return;
		if (failure.storage) storageError = failure.message;
		else if (origin === "status") statusError = failure.message;
		else actionError = failure.message;
	}

	async function refresh(manual = false) {
		if (!config || !session?.order || checking || paying || storageBlocked || controller?.signal.aborted) return;
		clearTimeout(timer);
		if (manual) pollCount = 0;
		checking = true;
		pollCount++;
		let delay = 5000;
		try {
			const current = await loadOrder(config, session.order.orderRef, session.intent.accessToken, controller?.signal);
			session = attachOrder(sessionStorage, config, session, current);
			statusError = "";
		} catch (err) {
			showError(err, "status");
			delay = err instanceof ApiError && err.retryAfter ? Math.max(5000, Math.min(err.retryAfter * 1000, 60000)) : 15000;
			if (err instanceof ApiError && [403, 404].includes(err.status)) pollCount = 60;
		} finally {
			checking = false;
			if (!controller?.signal.aborted && !storageBlocked && !document.hidden && pollCount < 60 && canPoll)
				timer = setTimeout(refresh, delay);
		}
	}

	async function pay() {
		if (!config || !session?.order || paying || checking || storageBlocked || !canPay) return;
		paying = true;
		actionError = "";
		message = "";
		clearTimeout(timer);
		try {
			const payment = await startPayment(
				config,
				session.order.orderRef,
				session.intent.accessToken,
				session.paymentRequestId,
				controller?.signal,
			);
			if (payment.paymentUrl) location.assign(trustedPaymentUrl(payment.paymentUrl, config));
			else if (!payment.attentionCode && !["paid", "closed", "manual_review"].includes(payment.paymentState))
				message = "Проверяем состояние платежа. Если страница банка не открылась, проверьте заказ и повторите переход к оплате.";
		} catch (err) {
			showError(err);
		} finally {
			paying = false;
		}
		void refresh();
	}

	async function newOrder() {
		if (!config || !canStartNewOrder(order) || checking || paying) return;
		try {
			clearSession(sessionStorage, config);
			await goto(resolve("/tickets"));
		} catch (err) {
			showError(err);
		}
	}

	function statusText(value: OrderStatus) {
		if (value.attentionCode || value.paymentState === "manual_review" || value.fulfillmentState === "manual_review")
			return "Заказ требует проверки организатором. Не оплачивайте его повторно и обратитесь к нам с номером заказа.";
		if (value.fulfillmentState === "issued" && value.deliveryState === "sent")
			return "Билеты отправлены на email покупателя. Проверьте также папку «Спам».";
		if (value.paymentState === "paid")
			return value.deliveryState === "failed"
				? "Оплата подтверждена. Доставка билетов задерживается; обратитесь к организатору, если письмо не приходит."
				: "Оплата подтверждена. Готовим билеты и отправляем их на email покупателя.";
		if (value.paymentState === "closed" && value.reservationState === "released")
			return "Оплата этого заказа завершена без покупки. Бронь снята.";
		if (value.paymentState === "unknown" || value.paymentState === "registering")
			return "Уточняем результат обращения к банку. Не создавайте и не оплачивайте другой заказ вместо этого.";
		return "Билеты забронированы. Завершите оплату на странице банка.";
	}
</script>

<svelte:head>
	<title>{getTitle("Ваш заказ")}</title>
	<meta name="robots" content="noindex, nofollow" />
	<meta name="referrer" content="no-referrer" />
</svelte:head>

<section class="result">
	<h1 class="h2">Ваш заказ</h1>
	{#if loading}<p role="status">Проверяем заказ…</p>
	{:else if order}
		<h2 class="h3">Заказ №{order.orderNumber}</h2>
		<p>Сумма: <strong>{money(order.total)}</strong></p>
		<p class="status" role="status" data-testid="order-status">{statusText(order)}</p>
		{#if order.reservationState === "held"}<p>Срок брони: {new Date(order.expiresAt).toLocaleString("ru-RU")}.</p>
			<p>После этого времени сервер уточнит результат оплаты. Время на этой странице само по себе не подтверждает отмену платежа.</p>{/if}
		{#if canPay}<button type="button" class="checkout-action" disabled={checking || paying || storageBlocked} onclick={pay}
				>Перейти к оплате</button
			>{/if}
		<button type="button" class="checkout-action secondary" disabled={checking || paying || storageBlocked} onclick={() => refresh(true)}
			>Проверить состояние заказа</button
		>
		{#if canStartNewOrder(order)}<button
				type="button"
				class="checkout-action secondary"
				disabled={checking || paying || storageBlocked}
				onclick={newOrder}>Оформить другой заказ</button
			>{/if}
	{:else if session}
		<p>Ответ на оформление не был сохранён. Продолжите существующую попытку на странице билетов.</p>
	{:else}
		<p>В этой вкладке нет сохранённого заказа. Если вы уже оплатили билеты, проверьте email покупателя или обратитесь к организатору.</p>
	{/if}
	{#if checking || paying}<p role="status">{paying ? "Открываем оплату…" : "Проверяем состояние…"}</p>{/if}
	{#if message && bankPending}<p role="status">{message}</p>{/if}
	{#if error}<p class="error" role="alert">{error}</p>{/if}
	<p>Билеты доставляются PNG-вложениями по email. Для возврата напишите организатору с указанием номера билета.</p>
	<a href={resolve("/tickets")}>{session && !order ? "Продолжить оформление" : "К билетам"}</a>
	{#if supportEmail}<a href={`mailto:${supportEmail}`}>{supportEmail}</a>{/if}
</section>

<style>
	.result {
		max-width: 900px;
		margin: 0 auto;
		padding: 4rem 1.5rem 8rem;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 1.5rem;
	}
	.status {
		border: 2px solid var(--color-orange);
		padding: 1.5rem;
		border-radius: 0.7rem;
		font-weight: 700;
	}
	.secondary {
		background: var(--theme-secondary-bg);
		color: var(--theme-secondary-text);
	}
	a {
		text-decoration: underline;
	}
	.error {
		color: tomato;
	}
</style>

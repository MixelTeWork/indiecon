<script lang="ts">
	import { onMount } from "svelte";
	import { resolve } from "$app/paths";
	import PurchaseSupport from "../PurchaseSupport.svelte";
	import OrderTickets from "./OrderTickets.svelte";
	import { getTitle } from "$lib/utils/getTtile";
	import { ApiError } from "$lib/api/api";
	import {
		salesConfiguration,
		checkPayment,
		loadOrder,
		money,
		startPayment,
		trustedPaymentUrl,
		validTicketFiles,
		type PurchasedTickets,
		type OrderStatus,
	} from "$lib/api/sales";
	import { checkoutError, orderPath, paymentTimeLeft, watchReservationDeadline } from "$lib/checkout/browser";
	import "$lib/checkout/actions.css";
	import {
		archivedOrders,
		attachOrder,
		canStartNewOrder,
		CheckoutStorageError,
		isExpired,
		markPaymentStarted,
		needsPaymentVerification,
		readArchivedOrder,
		readSession,
		updateCheckout,
		watchCheckout,
		type CheckoutSession,
		type ReservedCheckoutSession,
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
	let retryAttempt = $state(0);
	// The browser ledger only stores the order status, never ticket links or visitor names.
	let ticketFiles = $state<PurchasedTickets>();
	let paymentResult = $state<OrderStatus["paymentState"] | null>(null);
	let previous = $state<ReservedCheckoutSession | null>(null);
	let previousChecked = $state(false);
	let archived = $state(false);
	let now = $state(Date.now());
	let serverExpired = $state(false);
	let controller: AbortController | null = null;
	const order = $derived(session?.order ?? null);
	const paymentStarted = $derived(!!session?.order && session.paymentStarted);
	const retryAfter = $derived(session?.order ? session.retryAfter : 0);
	const retryPaused = $derived(retryAfter > now);
	const expired = $derived(!!order && isExpired(order, now));
	const storageBlocked = $derived(!!storageError);
	const error = $derived(storageError || actionError || statusError);
	const awaitingPayment = $derived(!archived && !expired && order && paymentPending(order, paymentResult));
	const canPay = $derived(awaitingPayment && !statusError);

	$effect(() => {
		if (!serverExpired) return watchReservationDeadline(order, (time) => (now = time));
	});

	function paymentPending(value: OrderStatus, result: OrderStatus["paymentState"] | null = null) {
		return (
			value.reservationState === "held" &&
			!value.attentionCode &&
			!["paid", "closed", "manual_review"].includes(result ?? value.paymentState) &&
			value.fulfillmentState === "pending"
		);
	}

	// A second tab may have finished payment. Do not follow it to a new order.
	function syncPayment() {
		if (!config || !session?.order || !awaitingPayment || checking || paying) return;
		try {
			const saved = readSession(localStorage, config);
			if (!saved?.order || saved.order.orderRef !== session.order.orderRef || saved.paymentRequestId !== session.paymentRequestId) return;
			if (paymentPending(saved.order)) return;
			session = saved;
			paymentResult = null;
			statusError = "";
			actionError = "";
			message = "";
		} catch (err) {
			showError(err);
		}
	}

	function restoreSession() {
		ticketFiles = undefined;
		serverExpired = false;
		retryAttempt = 0;
		paymentResult = null;
		controller?.abort();
		controller = new AbortController();
		checking = false;
		paying = false;
		session = null;
		storageError = "";
		statusError = "";
		actionError = "";
		message = "";
		const query = new URLSearchParams(location.search);
		const returning = query.has("checkout");
		const ref = query.get("checkout") ?? query.get("order") ?? history.state?.checkoutOrder ?? null;
		previous = null;
		previousChecked = false;
		try {
			if (config) {
				// The bank redirect selects a local order, never a payment outcome.
				const current = readSession(localStorage, config);
				archived = ref !== null && ref !== current?.order?.orderRef;
				session = archived && ref !== null ? readArchivedOrder(localStorage, config, ref) : current;
				if (!archived && session?.order)
					previous =
						archivedOrders(localStorage, config).orders.find(
							(entry) => entry.order.orderRef !== order?.orderRef && needsPaymentVerification(entry),
						) ?? null;
			}
		} catch (err) {
			storageError = err instanceof CheckoutStorageError ? err.message : new CheckoutStorageError().message;
		}
		const url = location.pathname + (archived && ref !== null ? `?order=${encodeURIComponent(ref)}` : "");
		// Pin this history entry to its order even if another tab starts a new one.
		history.replaceState({ ...history.state, checkoutOrder: session?.order?.orderRef ?? ref }, "", url);
		loading = false;
		if (order) void refresh(returning);
	}

	onMount(() => {
		restoreSession();
		function restoreFromHistory(event: PageTransitionEvent) {
			if (event.persisted) restoreSession();
		}
		const stopWatching = config ? watchCheckout(config, syncPayment) : undefined;
		window.addEventListener("pageshow", restoreFromHistory);
		return () => {
			stopWatching?.();
			controller?.abort();
			window.removeEventListener("pageshow", restoreFromHistory);
		};
	});

	function showError(err: unknown, origin: "action" | "status" = "action") {
		const failure = checkoutError(
			err,
			origin === "status" ? "Не удалось обновить статус. Попробуйте ещё раз." : "Не удалось открыть страницу оплаты. Попробуйте ещё раз.",
		);
		if (!failure) return;
		if (failure.storage) storageError = failure.message;
		else if (origin === "status") statusError = failure.message;
		else actionError = failure.message;
	}

	async function refresh(verify = false) {
		if (!config || !session?.order || checking || paying || storageBlocked || controller?.signal.aborted) return;
		retryAttempt = 0;
		message = "";
		const selected = session;
		const signal = controller?.signal;
		const inArchive = archived;
		ticketFiles = undefined;
		checking = true;
		try {
			const read = verify ? checkPayment : loadOrder;
			const current = await read(config, selected.order.orderRef, selected.intent.accessToken, signal);
			if (signal?.aborted || session !== selected) return;
			const updated = await updateCheckout(config, () => attachOrder(localStorage, config, selected, current, inArchive));
			if (signal?.aborted || session !== selected) return;
			session = updated;
			if (validTicketFiles(current.ticketFiles)) ticketFiles = current.ticketFiles;
			retryAttempt = current.retryAttempt ?? 0;
			paymentResult = null;
			statusError = "";
			actionError = "";
		} catch (err) {
			if (!signal?.aborted) showError(err, "status");
		} finally {
			if (!signal?.aborted) checking = false;
		}
	}

	async function checkPrevious() {
		if (!config || !previous || checking || paying || storageBlocked) return;
		const selected = previous;
		const signal = controller?.signal;
		checking = true;
		actionError = "";
		try {
			const current = await checkPayment(config, selected.order.orderRef, selected.intent.accessToken, signal);
			if (signal?.aborted || previous !== selected) return;
			previous = await updateCheckout(config, () => attachOrder(localStorage, config, selected, current, true));
			previousChecked = true;
		} catch (err) {
			if (signal?.aborted) return;
			const failure = checkoutError(err, "Не удалось проверить предыдущую оплату.");
			if (failure?.storage) storageError = failure.message;
			else if (failure) {
				actionError = "Не удалось подтвердить результат предыдущей оплаты.";
				previousChecked = true;
			}
		} finally {
			if (!signal?.aborted) checking = false;
		}
	}

	async function pausePayment() {
		if (!config || !session?.order) return;
		try {
			const selected = session;
			session = await updateCheckout(config, () => markPaymentStarted(localStorage, config, selected, Date.now() + 60_000));
		} catch (err) {
			showError(err);
		}
	}

	async function pay() {
		if (!config || !session?.order || paying || checking || storageBlocked || !canPay || retryPaused || (previous && !previousChecked))
			return;
		paying = true;
		const signal = controller?.signal;
		const deadline = Date.parse(session.order.expiresAt);
		actionError = "";
		message = "";
		const resume = session.paymentStarted;
		const retry = retryAttempt;
		let requested = false;
		retryAttempt = 0;
		try {
			const selected = session;
			session = await updateCheckout(config, () => markPaymentStarted(localStorage, config, selected));
			if (signal?.aborted) return;
			requested = true;
			const payment = await startPayment(
				config,
				session.order.orderRef,
				session.intent.accessToken,
				session.paymentRequestId,
				resume,
				retry,
				signal,
			);
			if (signal?.aborted) return;
			if (payment.paymentUrl) {
				location.assign(trustedPaymentUrl(payment.paymentUrl, config));
				return;
			}
			if (payment.retryAttempt && !retry) {
				statusError = "";
				retryAttempt = payment.retryAttempt;
				return;
			}
			paymentResult = payment.paymentState;
			if (resume) await pausePayment();
			await refreshAfterPayment(signal);
		} catch (err) {
			if (signal?.aborted) return;
			if (err instanceof ApiError && err.code === "order_expired") {
				// A slow device clock must not re-enable a payment declined as expired by the server.
				serverExpired = true;
				now = Math.max(Date.now(), deadline);
			} else {
				if (requested && resume) await pausePayment();
				showError(err);
			}
		} finally {
			if (!signal?.aborted) paying = false;
		}
	}

	async function refreshAfterPayment(signal?: AbortSignal) {
		paying = false;
		await refresh();
		if (!signal?.aborted && canPay && !statusError && !storageBlocked && !retryPaused) {
			message = "Уточняем результат у банка. Чуть позже нажмите «Обновить статус».";
		}
	}

	function statusText(value: OrderStatus) {
		if (statusError && paymentResult === "paid") return "Оплата подтверждена. Нажмите «Обновить статус», чтобы проверить отправку билетов.";
		if (statusError && paymentResult === "closed") return "Оплата закрыта. Нажмите «Обновить статус».";
		if (statusError && paymentResult === "manual_review") return "Заказ требует проверки организатором. Не оплачивайте его повторно.";
		if (value.refundState === "full") return "Деньги за заказ возвращены полностью. Все билеты этого заказа недействительны.";
		if (value.refundState === "partial") return "Часть денег за заказ возвращена. Возвращённые билеты недействительны. Остальные билеты можно использовать.";
		if (value.attentionCode || value.paymentState === "manual_review" || value.fulfillmentState === "manual_review")
			return "Заказ требует проверки организатором. Не оплачивайте его повторно и обратитесь к нам с номером заказа.";
		if (value.fulfillmentState === "issued" && value.deliveryState === "sent")
			return "Билеты отправлены на вашу почту. Проверьте также папку «Спам».";
		if (value.paymentState === "paid" && value.fulfillmentState === "pending")
			return "Оплата подтверждена. Готовим билеты. Чуть позже нажмите «Обновить статус» или дождитесь письма.";
		if (value.paymentState === "paid")
			return value.deliveryState === "failed"
				? "Оплата подтверждена. Доставка билетов задерживается; обратитесь к организатору, если письмо не приходит."
				: "Оплата подтверждена. Билеты придут на вашу почту.";
		if (value.paymentState === "closed" && value.reservationState === "released") return "Заказ не был оплачен. Бронь снята.";
		if (expired) return "Срок оплаты истёк.";
		if (value.paymentState === "unknown" || value.paymentState === "registering") return "Уточняем результат оплаты.";
		if (retryAttempt) return "Платёж не прошёл. Попробуйте ещё раз или оплатите другой картой.";
		if (paymentStarted) return "Оплата пока не подтверждена.";
		return "Билеты забронированы. Завершите оплату на странице банка.";
	}
</script>

<svelte:head>
	<title>{getTitle("Ваш заказ")}</title>
	<meta name="robots" content="noindex, nofollow" />
	<meta name="referrer" content="no-referrer" />
</svelte:head>

<section class="result ym-hide-content">
	<h1 class="h2">Ваш заказ</h1>
	{#if loading}<p role="status">Проверяем заказ…</p>
	{:else if order}
		<h2 class="h3">Заказ #{order.orderNumber}</h2>
		<p>Сумма: <strong>{money(order.total)}</strong></p>
		<p class="status" role="status" data-testid="order-status">{statusText(order)}</p>
		{#if order.paymentState === "paid" && order.fulfillmentState === "issued" && (!order.attentionCode || order.refundState)}
			{#if ticketFiles}
				{#if order.refundState}<p>Ниже сохранены исходные копии всех билетов, включая возвращённые.</p>{/if}
				<OrderTickets listing={ticketFiles} />
			{:else if !checking && !storageBlocked && !statusError && order.deliveryState !== "sent"}
				<p>Чтобы проверить, готовы ли билеты для скачивания, нажмите «Обновить статус».</p>
			{/if}
		{/if}
		{#if expired && (order.attentionCode || order.paymentState === "manual_review" || order.fulfillmentState === "manual_review")}
			<p>Срок оплаты истёк.</p>
		{/if}
		{#if awaitingPayment}
			<p role="timer">Время на оплату — {paymentTimeLeft(order, now)}</p>
		{/if}
		{#if canPay && previous}
			{#if previousChecked}
				<p>
					<a class="ym-disable-tracklink" data-sveltekit-reload href={resolve(orderPath(previous.order))}
						>Заказ #{previous.order.orderNumber}</a
					>
					{#if previous.order.paymentState === "paid"}
						уже оплачен.
					{:else if previous.order.paymentState === "closed"}
						закрыт без оплаты.
					{:else}
						— результат оплаты пока неизвестен. Продолжайте, если вы его не оплачивали.{/if}
				</p>
			{:else}
				<p>Перед новой оплатой проверьте заказ #{previous.order.orderNumber}.</p>
				<button type="button" class="checkout-action secondary" disabled={checking || paying || storageBlocked} onclick={checkPrevious}
					>Проверить предыдущий заказ</button
				>
			{/if}
		{/if}
		{#if canPay && retryPaused}
			<p role="status">Форму оплаты открыть не удалось. Нажмите «Обновить статус». Если деньги списались, не платите повторно.</p>
		{:else if canPay && (!previous || previousChecked)}
			{#if message}<p role="status">{message}</p>{/if}
			<button type="button" class="checkout-action" disabled={checking || paying || storageBlocked} onclick={pay}>
				{retryAttempt ? "Повторить оплату" : paymentStarted ? "Продолжить оплату" : previous ? "Оплатить новый заказ" : "Перейти к оплате"}
			</button>
		{/if}
		<button
			type="button"
			class={ticketFiles || (canPay && !retryPaused) ? "refresh" : "checkout-action"}
			disabled={checking || paying || storageBlocked}
			onclick={() => refresh()}>Обновить статус</button
		>
		{#if canStartNewOrder(order, now)}
			<a href={resolve("/tickets")}>Оформить другой заказ</a>
		{/if}
	{:else if session}
		<p>Ответ на оформление не был сохранён. Продолжите существующую попытку на странице билетов.</p>
	{:else}
		<p>Заказ не найден в этом браузере. Если вы уже оплатили билеты, проверьте email покупателя или обратитесь к организатору.</p>
	{/if}
	{#if checking || paying}<p role="status">{paying ? "Открываем оплату…" : "Проверяем состояние…"}</p>{/if}
	{#if error}<p class="error" role="alert">{error}</p>{/if}
	<PurchaseSupport paid={order?.refundState !== "full" && (order?.paymentState === "paid" || paymentResult === "paid")} />
	<a href={resolve("/tickets")}>{session && !order ? "Продолжить оформление" : "К билетам"}</a>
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
	.refresh {
		background: transparent;
		border: 0;
		color: inherit;
		font: inherit;
		padding: 0.5rem 0;
		cursor: pointer;
	}
	a,
	.refresh {
		text-decoration: underline;
	}
	.error {
		color: var(--theme-error);
	}
</style>

<script lang="ts">
	import { onMount } from "svelte";
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { ApiError } from "$lib/api/api";
	import { checkoutError, orderPath, paymentTimeLeft, watchReservationDeadline } from "$lib/checkout/browser";
	import "$lib/checkout/actions.css";
	import {
		loadCatalog,
		money,
		quoteCart,
		reserveOrder,
		ticketCaption,
		type Cart,
		type CartItem,
		type OrderStatus,
		type Quote,
		type SaleCatalog,
		type SalesConfig,
	} from "$lib/api/sales";
	import {
		archivedOrders,
		attachOrder,
		canStartNewOrder,
		CheckoutStorageError,
		clearSession,
		createSession,
		hasCatalogConflict,
		isRejectedReservation,
		isExpired,
		readSession,
		updateCheckout,
		watchCheckout,
		type CheckoutSession,
		type PendingCheckoutSession,
		type ReservedCheckoutSession,
	} from "$lib/checkout/session";
	import Spinner from "$lib/components/Spinner.svelte";
	import Tickets from "./Tickets.svelte";
	import PurchaseSupport from "./PurchaseSupport.svelte";

	const { config }: { config: SalesConfig } = $props();
	let catalog = $state<SaleCatalog | null>(null);
	let loading = $state(true);
	let busy = $state(false);
	let catalogError = $state("");
	let actionError = $state("");
	let storageError = $state("");
	let buyerEmail = $state("");
	let confirmationEmail = $state("");
	let confirmationField = $state<HTMLInputElement>();
	let promoCode = $state("");
	let items = $state<CartItem[]>([]);
	let quote = $state<Quote | null>(null);
	let termsAccepted = $state(false);
	let saved = $state<CheckoutSession | null>(null);
	let previous = $state<ReservedCheckoutSession[]>([]);
	let incompleteHistory = $state(false);
	let now = $state(Date.now());
	let nextItemId = 0;
	let controller: AbortController | null = null;
	let refreshingCatalog = false;

	const storageBlocked = $derived(!!storageError);
	const checkoutBlocked = $derived(!!saved && !canStartNewOrder(saved.order, now));
	const emailMismatch = $derived(!!confirmationEmail && buyerEmail.trim() !== confirmationEmail.trim());
	const mismatchMessage = "Адреса электронной почты не совпадают";
	$effect(() => {
		confirmationField?.setCustomValidity(emailMismatch ? mismatchMessage : "");
	});
	const available = $derived(catalog?.ticketTypes.filter((type) => type.status === "available") ?? []);
	const cart = (): Cart => ({
		buyerEmail: buyerEmail.trim(),
		promoCode: promoCode.trim(),
		items: items.map((item) => ({ ...item, personName: item.personName.trim(), personLink: "" })),
	});

	$effect(() => watchReservationDeadline(saved?.order, (time) => (now = time)));

	function readHistory() {
		const history = archivedOrders(localStorage, config);
		previous = history.orders.filter((entry) => entry.order.orderRef !== saved?.order?.orderRef);
		incompleteHistory = history.incomplete;
	}

	function restoreCheckout(initial = false) {
		try {
			saved = readSession(localStorage, config);
			readHistory();
			storageError = "";
			if (initial && saved && !saved.order) {
				items = saved.intent.items.map((item) => ({ ...item }));
				buyerEmail = saved.intent.buyerEmail;
				confirmationEmail = saved.intent.buyerEmail;
				promoCode = saved.intent.promoCode;
			}
		} catch (err) {
			storageError = err instanceof CheckoutStorageError ? err.message : new CheckoutStorageError().message;
		}
	}

	onMount(() => {
		controller = new AbortController();
		restoreCheckout(true);
		const stopWatching = watchCheckout(config, restoreCheckout);
		void refreshCatalog();
		return () => {
			stopWatching();
			controller?.abort();
		};
	});

	async function refreshCatalog() {
		if (refreshingCatalog || controller?.signal.aborted) return;
		refreshingCatalog = true;
		try {
			catalog = await loadCatalog(config, controller?.signal);
			catalogError = "";
		} catch (err) {
			const failure = checkoutError(err, "Не удалось загрузить билеты. Попробуйте ещё раз.");
			if (failure) catalogError = failure.message;
		} finally {
			loading = false;
			refreshingCatalog = false;
		}
	}

	function showError(err: unknown, fallback: string) {
		const failure = checkoutError(err, fallback);
		if (!failure) return;
		if (failure.storage) storageError = failure.message;
		else actionError = failure.message;
	}

	function addTicket(typeId: number) {
		if (!catalog || items.length >= catalog.maxTickets || checkoutBlocked || busy || storageBlocked) return;
		if (!available.some((type) => type.typeId === typeId)) return;
		let clientItemId: string;
		do {
			clientItemId = `ticket-${++nextItemId}`;
		} while (items.some((item) => item.clientItemId === clientItemId));
		items.push({ clientItemId, typeId, personName: "", personLink: "" });
		clearQuote();
	}

	function decrease(typeId: number) {
		const selected = items.filter((item) => item.typeId === typeId).reverse();
		const item = selected.find((entry) => !entry.personName.trim()) ?? selected[0];
		if (!item) return;
		if (item.personName.trim() && !confirm(`Убрать билет посетителя «${item.personName.trim()}» из заказа?`)) return;
		removeTicket(item.clientItemId);
	}

	function clearTickets() {
		if (!confirm("Очистить заказ? Будут удалены билеты, данные посетителей, email покупателя и промокод.")) return;
		items = [];
		buyerEmail = "";
		confirmationEmail = "";
		promoCode = "";
		clearQuote();
	}

	function removeTicket(clientItemId: string) {
		if (checkoutBlocked || busy || storageBlocked) return;
		items = items.filter((item) => item.clientItemId !== clientItemId);
		clearQuote();
	}

	function clearQuote() {
		quote = null;
		termsAccepted = false;
		actionError = "";
	}

	async function calculate() {
		if (busy || checkoutBlocked || storageBlocked) return;
		if (emailMismatch) return;
		clearQuote();
		busy = true;
		try {
			quote = await quoteCart(config, cart(), controller?.signal);
			// The static catalog can predate a price change by the organizer.
			for (const item of quote.items) {
				const type = catalog?.ticketTypes.find((type) => type.typeId === item.typeId);
				if (type) type.price = item.basePrice;
			}
		} catch (err) {
			showError(err, "Не удалось рассчитать стоимость. Попробуйте ещё раз.");
			if (hasCatalogConflict(err)) void refreshCatalog();
		} finally {
			busy = false;
		}
	}

	async function confirmOrder() {
		if (busy || storageBlocked || checkoutBlocked || !quote || !termsAccepted) return;
		actionError = "";
		busy = true;
		try {
			// Persist the intent before the first request that can reserve tickets.
			const { quoteHash } = quote;
			const intent = await updateCheckout(config, () => createSession(localStorage, config, cart(), quoteHash));
			saved = intent;
			readHistory();
			await sendIntent(intent);
		} catch (err) {
			showError(err, "Не получили подтверждение заказа. Нажмите «Продолжить заказ», чтобы проверить эту попытку.");
		} finally {
			busy = false;
		}
	}

	async function continueOrder() {
		if (!saved || busy || storageBlocked) return;
		if (saved.order) {
			await goto(resolve(orderPath(saved.order)));
			return;
		}
		actionError = "";
		busy = true;
		try {
			await sendIntent(saved);
		} catch (err) {
			showError(err, "Не получили подтверждение заказа. Нажмите «Продолжить заказ», чтобы проверить эту попытку.");
		} finally {
			busy = false;
		}
	}

	async function sendIntent(session: PendingCheckoutSession) {
		try {
			const order = await reserveOrder(config, session.intent, controller?.signal);
			saved = await updateCheckout(config, () => attachOrder(localStorage, config, session, order));
			await goto(resolve(orderPath(order)));
		} catch (err) {
			if (err instanceof ApiError && isRejectedReservation(err.status, err.code)) {
				// This exact intent was rejected before reservation. A new confirmation is required.
				await updateCheckout(config, () => clearSession(localStorage, config, session));
				restoreCheckout();
				clearQuote();
				if (hasCatalogConflict(err)) void refreshCatalog();
			}
			throw err;
		}
	}
</script>

{#snippet orderSummary(order: OrderStatus, current = false)}
	<strong>{money(order.total)}</strong>
	<span>
		{#if order.refundState}
			{order.refundState === "full" ? "Полный возврат" : "Частичный возврат"}
		{:else if order.attentionCode || order.paymentState === "manual_review" || order.fulfillmentState === "manual_review"}
			На проверке
		{:else if order.paymentState === "paid"}
			Оплачен
		{:else if order.paymentState === "closed"}
			Закрыт без оплаты
		{:else if isExpired(order, now)}
			Срок оплаты истёк. Оплата не подтверждена
		{:else}
			{order.paymentState === "not_started" ? "Забронирован" : "Оплата не подтверждена"}
			{#if current && order.reservationState === "held"}
				· <span role="timer">Время на оплату — {paymentTimeLeft(order, now)}</span>
			{/if}
		{/if}
	</span>
{/snippet}

<div class="checkout">
	{#if loading}<p class="page-width notice-line" role="status">Загружаем билеты…</p>{/if}
	{#if storageError}<p class="page-width notice-line error" role="alert">{storageError}</p>{/if}
	{#if catalogError}
		<div class="page-width notice-line">
			<p class="error" role="alert">{catalogError}</p>
			<button type="button" class="checkout-action secondary" onclick={refreshCatalog}>Обновить список билетов</button>
		</div>
	{/if}
	{#if saved}
		<div class="page-width notice saved-order ym-hide-content">
			{#if saved.order}
				<h3>Заказ #{saved.order.orderNumber}</h3>
				<p class="saved-summary">{@render orderSummary(saved.order, true)}</p>
				<p>Статус на момент последней проверки.</p>
				<a class="ym-disable-tracklink" href={resolve(orderPath(saved.order))}
					>{checkoutBlocked && !saved.paymentStarted ? "Продолжить заказ" : "Проверить заказ"}</a
				>
			{:else}
				<h3>Заказ ожидает подтверждения</h3>
				<button type="button" class="checkout-action" onclick={continueOrder} disabled={busy || storageBlocked}>Продолжить заказ</button>
				{#if actionError}<p class="error" role="alert">{actionError}</p>{/if}
			{/if}
		</div>
	{/if}
	{#if incompleteHistory}
		<p class="page-width notice-line" role="status">Некоторые предыдущие заказы не удалось прочитать. Проверьте письма с билетами.</p>
	{/if}
	{#if previous.length}
		<details class="page-width history notice-line ym-hide-content">
			<summary>Предыдущие заказы ({previous.length})</summary>
			<p>Заказы, сохранённые в этом браузере. Откройте заказ, чтобы проверить актуальный статус.</p>
			<ul>
				{#each previous as { order } (order.orderRef)}
					<li>
						<a class="ym-disable-tracklink" href={resolve(orderPath(order))}>Заказ #{order.orderNumber}</a>
						{@render orderSummary(order)}
					</li>
				{/each}
			</ul>
		</details>
	{/if}
	{#if catalog}
		<Tickets
			{catalog}
			{quote}
			items={checkoutBlocked ? [] : items}
			disabled={busy || storageBlocked || checkoutBlocked}
			onAddTicket={addTicket}
			onDecrease={decrease}
			onClear={clearTickets}
		/>
	{/if}
	<div class="page-width support"><PurchaseSupport /></div>
	{#if catalog}
		{#if items.length && !checkoutBlocked}
			<form
				id="checkout"
				class="page-width"
				onsubmit={(event) => {
					event.preventDefault();
					void calculate();
				}}
				oninput={clearQuote}
			>
				<fieldset disabled={busy || storageBlocked}>
					<legend class="h3">Ваш заказ — {items.length} из {catalog.maxTickets} билетов</legend>
					<p>Укажите данные каждого посетителя. Билеты придут PNG-вложениями на email покупателя.</p>
					<div class="email-fields">
						<label
							>Email покупателя<input
								class="ym-disable-keys"
								name="buyerEmail"
								type="email"
								required
								maxlength="254"
								autocomplete="email"
								bind:value={buyerEmail}
							/></label
						>
						<label
							>Повторите email<input
								class="ym-disable-keys"
								name="confirmationEmail"
								bind:this={confirmationField}
								type="email"
								required
								maxlength="254"
								autocomplete="off"
								bind:value={confirmationEmail}
								aria-invalid={emailMismatch || undefined}
								aria-describedby={emailMismatch ? "checkout-email-error" : undefined}
							/></label
						>
						{#if emailMismatch}<p class="error" id="checkout-email-error" role="alert">{mismatchMessage}</p>{/if}
					</div>
					{#each items as item, index (item.clientItemId)}
						<div class="visitor" data-testid="cart-item">
							<h4>Билет {index + 1}</h4>
							<label
								>Вид билета<select bind:value={item.typeId} required>
									{#if !available.some((type) => type.typeId === item.typeId)}<option value={item.typeId} disabled
											>Выбранный вид временно недоступен</option
										>{/if}
									{#each available as type (type.typeId)}<option value={type.typeId}>{ticketCaption(catalog.event, type).label}</option
										>{/each}
								</select></label
							>
							<label
								>Имя посетителя<input
									class="ym-disable-keys"
									name={`personName-${index}`}
									required
									maxlength="256"
									autocomplete="off"
									bind:value={item.personName}
								/></label
							>
							<button type="button" class="text-button" onclick={() => removeTicket(item.clientItemId)}>Удалить билет {index + 1}</button>
						</div>
					{/each}
					<label
						>Промокод (необязательно)<input
							class="ym-disable-keys"
							name="promoCode"
							maxlength="64"
							autocomplete="off"
							bind:value={promoCode}
						/></label
					>
					<button type="submit" class="checkout-action">Рассчитать стоимость</button>
					{#if !quote && actionError}<p class="error" role="alert">{actionError}</p>{/if}
				</fieldset>
			</form>
			{#if quote}
				<div class="page-width summary" aria-live="polite" data-testid="order-quote">
					<h3 class="h3">Стоимость заказа</h3>
					<ul>
						{#each quote.items as price, index (price.clientItemId)}
							{@const type = catalog.ticketTypes.find((type) => type.typeId === price.typeId)}
							<li>
								{type ? ticketCaption(catalog.event, type).label : ""}
								· <span class="ym-hide-content">{items[index].personName.trim()}</span> — {money(price.finalPrice)}
								{#if price.promoApplied}<span class="discount">Скидка {money(price.discountAmount)} с {money(price.basePrice)}</span>{/if}
							</li>{/each}
					</ul>
					{#if quote.promoLimited}
						<p class="notice">
							Оставшихся использований промокода не хватило на все билеты, он был применён к {quote.discountedCount} из {items.length} билетов,
							с максимально возможной выгодой.
						</p>
					{:else if promoCode.trim() && quote.discountedCount === 0}
						<p class="notice">Промокод не применён ни к одному билету.</p>
					{:else if quote.discountedCount > 0 && quote.discountedCount < items.length}
						<p class="notice">Промокод применён к {quote.discountedCount} из {items.length} билетов.</p>
					{/if}
					<p class="total">Итого: {money(quote.total)}</p>
					<p>После подтверждения билеты будут забронированы. Изменить состав оформленного заказа нельзя.</p>
					<p>Платёжные данные вводятся на странице банка.</p>
					<form
						onsubmit={(event) => {
							event.preventDefault();
							void confirmOrder();
						}}
					>
						<div class="purchase-terms">
							<input
								id="accept-purchase-terms"
								type="checkbox"
								aria-labelledby="purchase-terms-text"
								required
								disabled={busy || storageBlocked}
								bind:checked={termsAccepted}
							/>
							<p id="purchase-terms-text">
								<label for="accept-purchase-terms">Я соглашаюсь с</label>
								<a href={resolve("/event-rules")} target="_blank" rel="noopener noreferrer">правилами мероприятия</a>,
								<a href={resolve("/offer")} target="_blank" rel="noopener noreferrer">условиями публичной оферты</a>
								и
								<a href={resolve("/privacy-policy")} target="_blank" rel="noopener noreferrer">политикой обработки персональных данных</a>.
							</p>
						</div>
						<button type="submit" class="checkout-action" disabled={busy || storageBlocked || !termsAccepted}>
							Подтвердить заказ на {money(quote.total)}
						</button>
						{#if actionError}<p class="error" role="alert">{actionError}</p>{/if}
					</form>
				</div>
			{/if}
		{/if}
	{/if}
	{#if busy}<Spinner />{/if}
</div>

<style>
	.checkout {
		display: grid;
	}

	#checkout {
		scroll-margin-top: calc(var(--header-height) + 1rem);
	}

	.support {
		margin-block: 1.5rem;
		text-align: center;
	}

	.saved-summary,
	.history li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.5rem 1.5rem;
		span {
			flex: 1 1 15rem;
		}
	}

	.history {
		summary {
			cursor: pointer;
			font-weight: 700;
		}
		p {
			margin-block: 0.8rem;
			font-size: 0.9em;
		}
		ul {
			padding: 0;
			list-style: none;
		}
		li {
			padding-block: 0.8rem;
			border-top: 1px solid currentColor;
		}
	}

	.checkout > form,
	.checkout > .summary,
	.saved-order,
	.notice-line {
		margin-block: 1.5rem;
	}

	form,
	fieldset,
	.summary {
		display: grid;
		gap: 1.5rem;
	}
	h3,
	h4 {
		font-size: 1.3rem;
		font-weight: 800;
	}

	.error {
		color: var(--theme-error);
		text-align: center;
	}
	label {
		display: grid;
		gap: 0.6rem;
	}
	.purchase-terms {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: start;
		gap: 0.75rem;
	}
	.purchase-terms label {
		display: inline;
	}
	.purchase-terms input {
		width: 1.25rem;
		height: 1.25rem;
		margin-block-start: 0.12em;
		padding: 0;
		accent-color: var(--theme-main-link);
	}
	input,
	select {
		border: 2px solid currentColor;
		border-radius: 0.4rem;
		padding: 0.8rem;
		width: 100%;
		min-width: 0;
	}
	legend {
		padding-bottom: 1rem;
	}
	.email-fields {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1.5rem;
	}
	.email-fields .error {
		grid-column: 1 / -1;
		text-align: start;
	}
	.visitor {
		padding: 1.5rem;
		border: 2px solid currentColor;
		border-radius: 0.7rem;
		display: grid;
		gap: 1rem;
	}
	.text-button {
		justify-self: start;
		text-decoration: underline;
		cursor: pointer;
	}
	.summary,
	.notice {
		border: 2px solid var(--color-orange);
		border-radius: 0.7rem;
		padding: 1.5rem;
	}
	.notice p {
		margin: 1rem 0;
	}
	.summary ul {
		padding-left: 1.5rem;
	}
	.summary li {
		margin-bottom: 0.7rem;
	}
	.discount {
		display: block;
		color: var(--theme-main-text-muted);
	}
	.total {
		font-size: 1.5rem;
		font-weight: 800;
	}
	a {
		text-decoration: underline;
	}
	@media (max-width: 700px) {
		.email-fields {
			grid-template-columns: 1fr;
		}
	}
</style>

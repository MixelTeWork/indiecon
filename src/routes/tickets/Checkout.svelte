<script lang="ts">
	import { onMount } from "svelte";
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { ApiError } from "$lib/api/api";
	import { checkoutError, onCheckoutVisibility } from "$lib/checkout/browser";
	import "$lib/checkout/actions.css";
	import {
		loadCatalog,
		money,
		quoteCart,
		reserveOrder,
		ticketDates,
		type Cart,
		type CartItem,
		type Quote,
		type SaleCatalog,
		type SalesConfig,
	} from "$lib/api/sales";
	import {
		attachOrder,
		CheckoutStorageError,
		clearSession,
		createSession,
		isRejectedReservation,
		readSession,
		type CheckoutSession,
		type PendingCheckoutSession,
	} from "$lib/checkout/session";
	import Spinner from "$lib/components/Spinner.svelte";
	import Tickets from "./Tickets.svelte";

	const { config }: { config: SalesConfig } = $props();
	let catalog = $state<SaleCatalog | null>(null);
	let loading = $state(true);
	let busy = $state(false);
	let catalogError = $state("");
	let actionError = $state("");
	let storageError = $state("");
	let buyerEmail = $state("");
	let confirmationEmail = $state("");
	let promoCode = $state("");
	let items = $state<CartItem[]>([]);
	let quote = $state<Quote | null>(null);
	let termsAccepted = $state(false);
	let saved = $state<CheckoutSession | null>(null);
	let nextItemId = 0;
	let controller: AbortController | null = null;
	let refreshingCatalog = false;
	let refreshTimer: ReturnType<typeof setTimeout> | undefined;

	const storageBlocked = $derived(!!storageError);
	const error = $derived(storageError || actionError || catalogError);
	const available = $derived(catalog?.ticketTypes.filter((type) => type.status === "available") ?? []);
	const cart = (): Cart => ({
		buyerEmail: buyerEmail.trim(),
		promoCode: promoCode.trim(),
		items: items.map((item) => ({ ...item, personName: item.personName.trim(), personLink: item.personLink.trim() })),
	});

	onMount(() => {
		controller = new AbortController();
		try {
			saved = readSession(sessionStorage, config);
			if (saved && !saved.order) {
				items = saved.intent.items.map((item) => ({ ...item }));
				buyerEmail = saved.intent.buyerEmail;
				confirmationEmail = saved.intent.buyerEmail;
				promoCode = saved.intent.promoCode;
			}
		} catch {
			storageError = new CheckoutStorageError().message;
		}
		const stopWatching = onCheckoutVisibility(
			() => void refreshCatalog(),
			() => clearTimeout(refreshTimer),
		);
		void refreshCatalog();
		return () => {
			controller?.abort();
			clearTimeout(refreshTimer);
			stopWatching();
		};
	});

	async function refreshCatalog() {
		if (document.hidden || saved || refreshingCatalog || controller?.signal.aborted) return;
		clearTimeout(refreshTimer);
		refreshingCatalog = true;
		try {
			catalog = await loadCatalog(config, controller?.signal);
			catalogError = "";
		} catch (err) {
			if (!catalog) showError(err, "catalog");
		} finally {
			loading = false;
			refreshingCatalog = false;
			if (!document.hidden && !saved && !controller?.signal.aborted) {
				refreshTimer = setTimeout(refreshCatalog, 30000);
			}
		}
	}

	function showError(err: unknown, origin: "action" | "catalog" = "action") {
		const failure = checkoutError(err, "Не удалось связаться с сервером. Попробуйте ещё раз.");
		if (!failure) return;
		if (failure.storage) storageError = failure.message;
		else if (origin === "catalog") catalogError = failure.message;
		else actionError = failure.message;
	}

	function addTicket(typeId: number) {
		if (!catalog || items.length >= catalog.maxTickets || saved || busy || storageBlocked) return;
		let clientItemId: string;
		do {
			clientItemId = `ticket-${++nextItemId}`;
		} while (items.some((item) => item.clientItemId === clientItemId));
		items.push({ clientItemId, typeId, personName: "", personLink: "" });
		clearQuote();
	}

	function removeTicket(clientItemId: string) {
		items = items.filter((item) => item.clientItemId !== clientItemId);
		clearQuote();
	}

	function clearQuote() {
		quote = null;
		termsAccepted = false;
	}

	async function calculate() {
		if (busy || saved) return;
		actionError = "";
		clearQuote();
		if (buyerEmail.trim() !== confirmationEmail.trim()) {
			actionError = "Адреса email не совпадают. Проверьте оба поля.";
			return;
		}
		busy = true;
		try {
			quote = await quoteCart(config, cart(), controller?.signal);
		} catch (err) {
			showError(err);
		} finally {
			busy = false;
		}
	}

	async function confirmOrder() {
		if (busy || storageBlocked || (!saved && (!quote || !termsAccepted))) return;
		actionError = "";
		busy = true;
		try {
			if (saved?.order) {
				await goto(resolve("/tickets/result"));
			} else if (saved) {
				await sendIntent(saved);
			} else if (quote) {
				// This write is the barrier before the first possible server-side reservation.
				saved = createSession(sessionStorage, config, cart(), quote.quoteHash);
				await sendIntent(saved);
			}
		} catch (err) {
			showError(err);
		} finally {
			busy = false;
		}
	}

	async function sendIntent(session: PendingCheckoutSession) {
		try {
			const order = await reserveOrder(config, session.intent, controller?.signal);
			saved = attachOrder(sessionStorage, config, session, order);
			await goto(resolve("/tickets/result"));
		} catch (err) {
			if (err instanceof ApiError && isRejectedReservation(err.status, err.code)) {
				// This exact intent was rejected before reservation. A new confirmation is required.
				clearSession(sessionStorage, config);
				saved = null;
				clearQuote();
				void refreshCatalog();
			}
			throw err;
		}
	}
</script>

<div class="checkout">
	{#if loading && !saved}<p class="page-width notice-line" role="status">Загружаем билеты…</p>{/if}
	{#if error}<p class="page-width notice-line error" role="alert">{error}</p>{/if}
	{#if saved}
		<div class="page-width notice saved-order" role="status">
			<h3>У вас есть незавершённый заказ</h3>
			<p>Продолжите его оформление. Повторная попытка восстановит этот же заказ.</p>
			<button type="button" class="checkout-action" onclick={confirmOrder} disabled={busy || storageBlocked}>Продолжить заказ</button>
		</div>
	{:else if catalog}
		<Tickets {catalog} addingDisabled={busy || storageBlocked || items.length >= catalog.maxTickets} onAddTicket={addTicket} />
		{#if items.length}
			<form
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
								name="confirmationEmail"
								type="email"
								required
								maxlength="254"
								autocomplete="off"
								bind:value={confirmationEmail}
							/></label
						>
					</div>
					{#each items as item, index (item.clientItemId)}
						<div class="visitor" data-testid="cart-item">
							<h4>Билет {index + 1}</h4>
							<label
								>Вид билета<select bind:value={item.typeId} required>
									{#if !available.some((type) => type.typeId === item.typeId)}<option value={item.typeId} disabled
											>Выбранный вид временно недоступен</option
										>{/if}
									{#each available as type (type.typeId)}<option value={type.typeId}>{type.name} — {ticketDates(type.validDates)}</option
										>{/each}
								</select></label
							>
							<label
								>Имя посетителя<input
									name={`personName-${index}`}
									required
									maxlength="256"
									autocomplete="off"
									bind:value={item.personName}
								/></label
							>
							<label
								>Ссылка посетителя (необязательно)<input
									name={`personLink-${index}`}
									maxlength="256"
									autocomplete="off"
									bind:value={item.personLink}
								/></label
							>
							<button type="button" class="text-button" onclick={() => removeTicket(item.clientItemId)}>Удалить билет {index + 1}</button>
						</div>
					{/each}
					<label>Промокод (необязательно)<input name="promoCode" maxlength="64" autocomplete="off" bind:value={promoCode} /></label>
					<button type="submit" class="checkout-action">Рассчитать стоимость</button>
				</fieldset>
			</form>
			{#if quote}
				<div class="page-width summary" aria-live="polite" data-testid="order-quote">
					<h3 class="h3">Стоимость заказа</h3>
					<ul>
						{#each quote.items as price, index (price.clientItemId)}<li>
								Билет {index + 1}: {money(price.finalPrice)}
								{#if price.promoApplied}<span class="discount">Скидка {money(price.discountAmount)} с {money(price.basePrice)}</span>{/if}
							</li>{/each}
					</ul>
					{#if promoCode && quote.discountedCount < items.length}<p class="notice">
							Промокод применён к {quote.discountedCount} из {items.length} билетов. При ограниченном числе применений выбраны билеты с наибольшей
							скидкой.
						</p>{/if}
					<p class="total">Итого: {money(quote.total)}</p>
					<p>После подтверждения билеты будут забронированы. Изменить состав оформленного заказа нельзя.</p>
					<p>
						Платёжные данные вводятся на странице банка. При проблемах с доставкой или для возврата обратитесь к организатору, указав номер
						заказа или билета.
					</p>
					<p><a href={resolve("/privacy-policy")}>Политика обработки персональных данных</a></p>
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
								<label for="accept-purchase-terms">Соглашаюсь с</label>
								<a href={resolve("/offer")} target="_blank" rel="noopener noreferrer">публичной офертой</a>
								и
								<a href={resolve("/event-rules")} target="_blank" rel="noopener noreferrer">правилами мероприятия</a>.
							</p>
						</div>
						<button type="submit" class="checkout-action" disabled={busy || storageBlocked || !termsAccepted}>
							Подтвердить заказ на {money(quote.total)}
						</button>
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
		color: tomato;
		text-align: center;
	}
	input:focus-visible,
	select:focus-visible,
	.text-button:focus-visible {
		outline: 3px solid var(--color-orange);
		outline-offset: 3px;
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

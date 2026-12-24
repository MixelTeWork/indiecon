<script lang="ts">
	import {
		availabilityText,
		money,
		ticketCaption,
		ticketDates,
		type CartItem,
		type Quote,
		type SaleCatalog,
		type SaleTicketType,
	} from "$lib/api/sales";
	import { tick } from "svelte";
	import Button from "$lib/components/button/Button.svelte";
	import { ticketFeatures, type FeatureList } from "$lib/content/festival";

	interface Props {
		catalog: SaleCatalog;
		items: CartItem[];
		quote: Quote | null;
		disabled: boolean;
		onAddTicket: (id: number) => void;
		onDecrease: (id: number) => void;
		onClear: () => void;
	}

	const { catalog, items, quote, disabled, onAddTicket, onDecrease, onClear }: Props = $props();
	const weekday = new Intl.DateTimeFormat("ru-RU", { weekday: "long", timeZone: "UTC" });
	const full = $derived(items.length >= catalog.maxTickets);
	const groups = $derived.by(() => {
		const categories: SaleTicketType[][] = [];
		for (const type of catalog.ticketTypes) {
			const group = categories.find((types) => types[0].category.id === type.category.id);
			if (group) group.push(type);
			else categories.push([type]);
		}
		return categories.map((types) => {
			const first = ticketFeatures[types[0].typeId];
			const common = types.every(({ typeId }) => ticketFeatures[typeId] === first);
			return { category: types[0].category, types, features: common ? first : undefined };
		});
	});
	const selected = $derived(
		catalog.ticketTypes
			.map((type) => {
				const count = items.filter((item) => item.typeId === type.typeId).length;
				const amount = quote
					? quote.items.reduce((sum, item) => (item.typeId === type.typeId ? sum + item.finalPrice : sum), 0)
					: type.price * count;
				return { type, count, amount };
			})
			.filter(({ count }) => count > 0),
	);
	const count = $derived(selected.reduce((sum, row) => sum + row.count, 0));
	const total = $derived(quote?.total ?? selected.reduce((sum, row) => sum + row.amount, 0));

	async function adjust(button: HTMLElement, typeId: number, change: (id: number) => void) {
		const controls = button.parentElement;
		const focused = document.activeElement === button;
		change(typeId);
		if (!focused) return;
		await tick();
		if (!button.isConnected || button.matches(":disabled")) {
			controls?.querySelector<HTMLButtonElement>("button:enabled")?.focus({ preventScroll: true });
		}
	}
</script>

{#snippet description(list: FeatureList)}
	<ul class="features">
		{#each list.included ?? [] as feature (feature)}
			<li>{feature}</li>
		{/each}
		{#each list.extra ?? [] as feature (feature)}
			<li class="extra">{feature}</li>
		{/each}
	</ul>
{/snippet}

<section class="catalog-background" aria-label={catalog.event.name}>
	<div class="page-width section-space types">
		{#each groups as { category, types, features } (category.id)}
			<article class="borderedCard ticket" data-testid="sale-ticket-category">
				<div class="details">
					<h3>
						<svg viewBox="0 0 16 16" fill={features?.heart ?? "var(--color-red-light)"} shape-rendering="crispEdges" aria-hidden="true">
							<path d="M2 0h2v1h2v1h1v2h2V2h1V1h2V0h2v1h1v1h1v8h-2v2h-2v2h-2v2H6v-2H4v-2H2v-2H0V2h1V1h1Z" />
						</svg>
						{ticketCaption(catalog.event, types[0]).title}
					</h3>
					{#if features}
						{@render description(features.benefits)}
					{/if}
				</div>
				<div class="variants">
					{#each types as type (type.typeId)}
						{@const quantity = selected.find((row) => row.type.typeId === type.typeId)?.count ?? 0}
						{@const available = type.status === "available"}
						{@const caption = ticketCaption(catalog.event, type)}
						{@const details = ticketFeatures[type.typeId]}
						<div
							class="variant"
							class:unavailable={!available}
							data-testid="sale-ticket-type"
							data-type-id={type.typeId}
							role="group"
							aria-label={caption.label}
						>
							<div class="date">
								{caption.variant}
								<small>{type.validDates.length > 1 ? ticketDates(type.validDates) : weekday.format(new Date(type.validDates[0]))}</small>
							</div>
							<strong>{money(type.price)}</strong>
							<div class="actions">
								{#if available || quantity}
									<div class:counter={quantity > 0} class="controls">
										{#if quantity}
											<Button
												small
												size={0.9}
												aria-label="Убрать билет"
												onclick={(e) => adjust(e.currentTarget, type.typeId, onDecrease)}
												{disabled}>−</Button
											>
											<b aria-live="polite">{quantity}</b>
										{/if}
										<Button
											small
											size={quantity ? 0.9 : 0.75}
											aria-label={quantity ? "Добавить билет" : undefined}
											onclick={(e) => adjust(e.currentTarget, type.typeId, onAddTicket)}
											disabled={disabled || full || !available}>{quantity ? "+" : "Купить билет"}</Button
										>
									</div>
								{/if}
								{#if !available}<span class="status">{availabilityText[type.status]}</span>{/if}
							</div>
							{#if !features && details}
								<div class="type-description">
									{@render description(details.benefits)}
									{#if details.gifts}{@render description(details.gifts)}{/if}
								</div>
							{/if}
						</div>
					{/each}
				</div>
				{#if features?.gifts}
					<div class="gifts">
						<h4>Сувениры</h4>
						{@render description(features.gifts)}
					</div>
				{/if}
			</article>
		{:else}
			<p>Билетов в продаже пока нет.</p>
		{/each}
	</div>
	{#if items.length && !disabled}
		<details class="summary">
			<summary class="page-width bar">
				<span>Ваш заказ</span>
				<div aria-live="polite">
					Билетов: {items.length} из {catalog.maxTickets}
					{#if count === items.length}<strong>{money(total)}</strong>{/if}
				</div>
			</summary>
			<div class="page-width selection">
				{#each selected as { type, count, amount } (type.typeId)}
					<div><span>{ticketCaption(catalog.event, type).label} × {count}</span><b>{money(amount)}</b></div>
				{/each}
				{#if count !== items.length}<p>Некоторых билетов уже нет в каталоге. Проверьте заказ.</p>{/if}
				<div>
					<a href="#checkout">К оформлению ↓</a>
					<button type="button" onclick={onClear}>Очистить</button>
				</div>
			</div>
		</details>
	{/if}
</section>

<style>
	.types {
		display: grid;
		gap: clamp(1.65rem, 2.5vw, 3rem);
	}

	.ticket {
		--bbm: 3;
		--theme-focus: #2452b1;
		--theme-button-frame: var(--color-blue);
		--theme-button-outline: var(--color-white);
		--theme-button-outline-width: 0px;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(28rem, 55%);
		gap: 1.25rem clamp(1rem, 3vw, 3rem);
		padding: clamp(1rem, 2.4vw, 2.5rem);
		background: var(--color-white);
		color: var(--color-black);
	}

	h3 {
		display: flex;
		align-items: center;
		gap: 0.4em;
		margin-top: 0.35em;
		font-size: clamp(1.4rem, 0.9rem + 1.1vw, 2.3rem);
		font-weight: 750;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}

	h3 svg {
		flex: none;
		width: 1em;
		overflow: visible;
		stroke: var(--color-blue);
		stroke-width: 1.5;
		paint-order: stroke fill;
	}

	.features {
		max-width: 43rem;
		margin-top: 0.9rem;
		padding-inline-start: 1.15em;
		list-style: disc;
		font-weight: 600;
	}

	.features .extra {
		list-style: "+ ";
	}

	.extra::marker {
		font-weight: 800;
		color: var(--color-blue-muted);
	}

	.features > li + li {
		margin-top: 0.25em;
	}

	.gifts {
		grid-column: 1 / -1;
		border-top: 1px solid var(--color-blue-pale);
		padding-top: 1rem;
	}

	.gifts h4 {
		font-weight: 700;
	}

	.gifts .features {
		max-width: none;
		margin-top: 0.5rem;
		padding: 0;
		columns: clamp(8.25rem, 36vw, 14rem) 4;
		font-size: 0.94em;
		font-weight: 500;
	}

	.gifts li {
		margin-inline-start: 1.15em;
		break-inside: avoid;
	}

	.type-description {
		grid-column: 1 / -1;
		font-size: 0.9rem;
	}

	.variants {
		min-width: 0;
		align-self: center;
	}

	.variant {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto clamp(9.5rem, 12vw, 12rem);
		align-items: center;
		gap: 0.75rem;
		padding-block: 0.75rem;
	}

	.variant + .variant {
		border-top: 1px solid var(--color-blue-pale);
	}

	.date {
		overflow-wrap: anywhere;
		font-weight: 700;
	}

	.date small {
		display: block;
		color: var(--color-blue-muted);
		font-weight: 550;
	}

	.date small::first-letter {
		text-transform: uppercase;
	}

	strong {
		font-size: clamp(1.1rem, 1.5vw, 1.4rem);
		font-weight: 750;
	}

	.actions {
		display: grid;
		gap: 0.5rem;
	}

	.controls {
		display: grid;
		scroll-margin-block: var(--header-height) 6rem;
	}

	.controls :global(.button-face) {
		padding-inline: 0.3em;
	}

	.counter {
		grid-template-columns: minmax(44px, 1fr) 1fr minmax(44px, 1fr);
		align-items: center;
		font-size: 1.2rem;
		text-align: center;
	}

	.counter :global(.button-face) {
		padding-inline: 0;
		font-family: Montserrat, sans-serif;
		font-weight: 700;
	}

	.unavailable {
		color: var(--color-blue-muted);
	}

	.status {
		padding: 0.75rem 0.25rem;
		background: #edf2fc;
		text-align: center;
		font-size: 0.9rem;
		font-weight: 650;
	}

	.summary {
		position: sticky;
		bottom: 0;
		z-index: 1;
		background: var(--color-black);
		border-top: 3px solid var(--color-blue-pale);
	}

	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		padding-block: 0.8rem;
		cursor: pointer;
		list-style: none;
	}

	.bar::-webkit-details-marker {
		display: none;
	}

	.bar span::after {
		content: " ↑";
	}

	.summary[open] .bar span::after {
		content: " ↓";
	}

	.selection {
		max-height: 36dvh;
		overflow-y: auto;
	}

	.selection div {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		padding-block: 0.6em;
		border-top: 1px solid var(--color-blue-muted);
	}

	.selection span {
		overflow-wrap: anywhere;
	}

	.selection a,
	.selection button {
		text-decoration: underline;
	}

	.bar span {
		padding-block: 0.5rem;
		font: 1.5rem/1 var(--display-font);
	}

	.bar div {
		text-align: right;
	}

	.bar strong {
		display: block;
		color: var(--color-orange);
	}

	@media (max-width: 900px) {
		.ticket {
			grid-template-columns: minmax(0, 1fr);
		}

		.variants {
			border-top: 1px solid var(--color-blue-pale);
		}

		.variant:last-child {
			padding-bottom: 0;
		}
	}

	@media (max-width: 560px) {
		.variant {
			grid-template-columns: minmax(0, 1fr) clamp(8.25rem, 39vw, 10rem);
			gap: 0.15rem 0.4rem;
		}

		.date {
			align-self: end;
		}

		.date small {
			display: none;
		}

		strong {
			font-size: 1rem;
			align-self: start;
		}

		.actions {
			grid-column: 2;
			grid-row: 1 / 3;
		}

		.bar {
			font-size: 0.8rem;
		}

		.bar span {
			font-size: 1.2rem;
		}
	}
</style>

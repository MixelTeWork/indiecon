<script lang="ts">
	import { availabilityText, money, ticketDates, type SaleCatalog } from "$lib/api/sales";
	import Button from "$lib/components/button/Button.svelte";
	import { ticketFeatures } from "$lib/content/festival";

	const { catalog, addingDisabled, onAddTicket }: { catalog: SaleCatalog; addingDisabled: boolean; onAddTicket: (id: number) => void } =
		$props();
</script>

<section class="catalog-background" aria-label={catalog.event.name}>
	<div class="page-width section-space types">
		{#each catalog.ticketTypes as type (type.typeId)}
			{@const features = ticketFeatures[type.typeId]}
			<article class="borderedCard ticket" data-testid="sale-ticket-type">
				<div class="details">
					<h3>{type.name}</h3>
					<p class="dates">{ticketDates(type.validDates)}</p>
					{#if features?.length}
						<ul class="features">
							{#each features as feature, index (index)}
								{@const [description, ...details] = feature.split(" + ")}
								<li>
									{description}
									{#if details.length}
										<ul>
											{#each details as detail, index (index)}<li>{detail}</li>{/each}
										</ul>
									{/if}
								</li>
							{/each}
						</ul>
					{/if}
				</div>
				<div class="purchase">
					<div>
						<strong>{money(type.price)}</strong>
						<p>{availabilityText[type.status]}</p>
					</div>
					<Button size={0.75} onclick={() => onAddTicket(type.typeId)} disabled={addingDisabled || type.status !== "available"}>
						Добавить билет
					</Button>
				</div>
			</article>
		{:else}
			<p>Билетов в продаже пока нет.</p>
		{/each}
	</div>
</section>

<style>
	.types {
		display: grid;
		gap: clamp(1.65rem, 2.5vw, 3rem);
	}

	.ticket {
		--bbm: 3;
		--theme-focus: #2452b1;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: clamp(1rem, 4vw, 5rem);
		padding: clamp(1rem, 3.2vw, 3.5rem);
		background: var(--color-white);
		color: var(--color-black);
	}

	h3,
	strong {
		font-size: clamp(1.4rem, 0.9rem + 1.1vw, 2.3rem);
		font-weight: 750;
		line-height: 1.15;
	}

	strong {
		white-space: nowrap;
	}

	.dates,
	.purchase p {
		margin-top: 0.35rem;
		color: var(--color-blue-muted);
	}

	.features {
		max-width: 43rem;
		margin-top: 0.9rem;
		padding-inline-start: 1.15em;
		list-style: disc;
		font-weight: 600;
	}

	.features ul {
		list-style: "+ ";
		list-style-position: inside;
	}

	.features > li + li {
		margin-top: 0.25em;
	}

	.purchase {
		display: grid;
		justify-items: end;
		gap: 0.8rem;
		text-align: right;
	}

	.purchase p {
		max-width: 19ch;
		margin-inline-start: auto;
	}

	@media (max-width: 700px) {
		.ticket {
			grid-template-columns: minmax(0, 1fr);
		}

		.purchase {
			grid-template-columns: minmax(0, 1fr) minmax(0, auto);
			align-items: center;
			justify-items: stretch;
			padding-top: 0.85rem;
			border-top: 1px solid var(--color-blue-pale);
			text-align: left;
		}

		.purchase p {
			margin-inline-start: 0;
		}

		.purchase :global(.button) {
			justify-self: end;
		}
	}
</style>

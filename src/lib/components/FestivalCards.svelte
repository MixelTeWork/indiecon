<script lang="ts">
	import type { FestivalCard } from "$lib/content/festival";
	import CarouselArrow from "./CarouselArrow.svelte";

	const {
		items,
		label,
		columns = 3,
		action = "Подробнее",
		showDescriptions = true,
		unavailable,
		hoverCaption,
		placeholder,
	}: {
		items: FestivalCard[];
		label: string;
		columns?: number;
		action?: string;
		showDescriptions?: boolean;
		unavailable?: string;
		hoverCaption?: string;
		placeholder?: string;
	} = $props();

	const rows = $derived(items.length > columns ? 2 : 1);
	let track: HTMLUListElement;

	function move(direction: number) {
		const { scrollLeft, scrollWidth, clientWidth } = track;
		const end = scrollWidth - clientWidth;
		const target = scrollLeft + clientWidth * direction;
		const next = direction === -1 && scrollLeft <= 1 ? end : direction === 1 && scrollLeft >= end - 1 ? 0 : target;
		track.scrollTo({ left: next });
	}
</script>

{#snippet card(item: FestivalCard)}
	{#if item.image}
		<img src={item.image} alt="" width="360" height="360" loading="lazy" decoding="async" />
	{:else if placeholder}
		<span class="placeholder-art" aria-hidden="true">{placeholder}</span>
	{/if}
	<span class="name">{item.title}</span>
{/snippet}

<div class="carousel" class:fits-desktop={items.length <= columns * rows} class:fits-tablet={items.length <= Math.min(2, columns) * rows}>
	{#if items.length > 1}
		<CarouselArrow label="Предыдущие {label}" onclick={() => move(-1)} />
	{/if}
	<ul class="card-track" style:--rows={rows} style:--desktop-columns={columns} bind:this={track} aria-label={label}>
		{#each items as item, index (index)}
			<li>
				{#if item.href}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a class="preview" href={item.href} target="_blank" rel="noopener noreferrer" aria-label={`${action} — ${item.title}`}>
						{@render card(item)}
					</a>
				{:else if hoverCaption}
					<button class="preview caption-preview" type="button" aria-label={hoverCaption} onclick={(event) => event.currentTarget.focus()}>
						{@render card(item)}
						<span class="hover-caption">{hoverCaption}</span>
					</button>
				{:else}
					<div class="preview">{@render card(item)}</div>
				{/if}
				{#if showDescriptions && item.description}
					<p class="description">{item.description}</p>
				{/if}
				{#if unavailable && !item.href}
					<p class="notice">{unavailable}</p>
				{/if}
			</li>
		{/each}
	</ul>
	{#if items.length > 1}
		<CarouselArrow label="Следующие {label}" next onclick={() => move(1)} />
	{/if}
</div>

<style>
	.carousel {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: clamp(0.35rem, 3vw, 3rem);
	}

	.card-track {
		--columns: var(--desktop-columns);
		--gap: clamp(0.8rem, 2.2vw, 2.25rem);
		flex: 1;
		min-width: 0;
		display: grid;
		grid-template-rows: repeat(var(--rows), auto);
		grid-auto-flow: column;
		grid-auto-columns: calc((100% - (var(--columns) - 1) * var(--gap)) / var(--columns));
		gap: var(--gap);
		overflow-x: auto;
		overscroll-behavior-inline: contain;
		scroll-snap-type: x mandatory;
		scroll-behavior: smooth;
		scrollbar-width: none;
	}

	li {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
		text-align: center;
		overflow-wrap: anywhere;
		scroll-snap-align: start;
	}

	.preview {
		display: grid;
		flex: 1;
		align-content: start;
		justify-items: center;
		gap: clamp(0.8rem, 2.5vw, 2rem);
		padding: clamp(0.65rem, 1.4vw, 1.3rem);
		border: clamp(2px, 0.26vw, 4px) solid currentColor;
	}

	a.preview:hover {
		background: var(--theme-surface);
	}

	a.preview:focus-visible {
		outline-offset: -5px;
	}

	.caption-preview {
		position: relative;
		outline-offset: -5px;
	}

	.hover-caption {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		padding: clamp(0.65rem, 1.4vw, 1.3rem);
		background: var(--theme-main-bg);
		font-weight: 700;
		text-align: center;
		opacity: 0;
		pointer-events: none;
	}

	.caption-preview:focus-visible .hover-caption {
		opacity: 1;
	}

	@media (hover: hover) {
		.caption-preview:hover .hover-caption {
			opacity: 1;
		}
	}

	@media (hover: none) {
		.caption-preview:focus .hover-caption {
			opacity: 1;
		}
	}

	img,
	.placeholder-art {
		width: 100%;
		aspect-ratio: var(--card-image-ratio, 1.09);
		object-fit: var(--card-image-fit, cover);
		border: 2px solid currentColor;
	}

	.placeholder-art {
		display: grid;
		place-items: center;
		font: clamp(5rem, 11vw, 10rem) / 1 var(--display-font);
	}

	.name {
		font-size: clamp(1rem, 1.55vw, 1.65rem);
		font-weight: 700;
		text-transform: uppercase;
	}

	.description,
	.notice {
		margin-inline: auto;
		max-width: 35ch;
	}

	.notice {
		color: var(--theme-main-text-muted);
	}

	@media (min-width: 901px) {
		.fits-desktop :global(.carousel-arrow) {
			display: none;
		}
	}

	@media (max-width: 900px) {
		.card-track {
			--columns: min(2, var(--desktop-columns));
		}
	}

	@media (641px <= width <= 900px) {
		.fits-tablet :global(.carousel-arrow) {
			display: none;
		}
	}

	@media (max-width: 640px) {
		.card-track {
			--columns: 1;
			grid-template-rows: auto;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.card-track {
			scroll-behavior: auto;
		}
	}
</style>

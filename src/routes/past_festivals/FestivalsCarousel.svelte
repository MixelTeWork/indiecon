<script lang="ts">
	import { untrack } from "svelte";
	import CarouselArrow from "$lib/components/CarouselArrow.svelte";

	interface Edition {
		year: number;
		title: string;
		name: string;
		review: string;
		coverHeight?: number;
	}

	const { editions }: { editions: Edition[] } = $props();
	const images = import.meta.glob<string>("../../lib/assets/underparty/past/*/*.webp", { eager: true, import: "default", query: "?url" });
	const photos = [1, 2, 3, 4, 5];
	let selected = $state(untrack(() => editions.length - 1));
	let photo = $state(0);
	const edition = $derived(editions[selected]);
	const cover = $derived(editionImage("cover"));
	const image = $derived(editionImage(photos[photo]));
	const smallImage = $derived(editionImage(`${photos[photo]}-small`));

	function editionImage(name: string | number) {
		return images[`../../lib/assets/underparty/past/${edition.year}/${name}.webp`];
	}

	function selectEdition(index: number) {
		selected = (index + editions.length) % editions.length;
		photo = 0;
	}

	function movePhoto(direction: number) {
		photo = (photo + direction + photos.length) % photos.length;
	}
</script>

<section class="archive" aria-label="Архив фестиваля">
	<div class="controls page-width section-space">
		<CarouselArrow label="Предыдущий фестиваль" onclick={() => selectEdition(selected - 1)} />
		<div class="edition" aria-live="polite">
			<p class="year h2">{edition.year}</p>
			<h2 class="h2">{edition.title}</h2>
			<img src={editionImage("logo")} alt="" width="144" height="144" loading="lazy" decoding="async" />
		</div>
		<CarouselArrow label="Следующий фестиваль" next onclick={() => selectEdition(selected + 1)} />
		<div class="points" aria-label="Выпуски фестиваля">
			{#each editions as item, index (item.year)}
				<button type="button" aria-label={`Фестиваль ${item.year}`} aria-pressed={selected === index} onclick={() => selectEdition(index)}>
					<span></span>
				</button>
			{/each}
		</div>
	</div>

	<div class="archive-media page-width">
		{#if cover && edition.coverHeight}
			<img
				class="cover"
				src={cover}
				alt={`Афиша ${edition.title} ${edition.year}`}
				width="1920"
				height={edition.coverHeight}
				loading="lazy"
				decoding="async"
			/>
		{/if}
		<div class="gallery">
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href={image} target="_blank" rel="noopener noreferrer" aria-label={`Открыть фотографию фестиваля ${edition.title}`}>
				<picture>
					{#if smallImage}
						<source media="(max-width: 700px)" srcset={smallImage} />
					{/if}
					<img src={image} alt={`${edition.title} ${edition.year}`} width="1440" height="760" loading="lazy" decoding="async" />
				</picture>
			</a>
			<div class="photo-controls">
				<CarouselArrow label="Предыдущее фото" onclick={() => movePhoto(-1)} />
				<CarouselArrow label="Следующее фото" next onclick={() => movePhoto(1)} />
			</div>
			<div class="points photo-points" aria-label="Фотографии фестиваля">
				{#each photos as key, index (key)}
					<button type="button" aria-label={`Фото ${key}`} aria-pressed={photo === index} onclick={() => (photo = index)}>
						<span></span>
					</button>
				{/each}
			</div>
		</div>
	</div>

	<div class="controls page-width section-space review">
		<CarouselArrow label="Предыдущий отзыв" onclick={() => selectEdition(selected - 1)} />
		<figure aria-live="polite">
			<p>Отзыв</p>
			<blockquote>«{edition.review}»</blockquote>
			<figcaption>{edition.name}</figcaption>
		</figure>
		<CarouselArrow label="Следующий отзыв" next onclick={() => selectEdition(selected + 1)} />
	</div>
</section>

<style>
	.archive {
		max-width: 120rem;
		margin-inline: auto;
	}

	.controls {
		--page-width: 109rem;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: clamp(0.35rem, 3vw, 3rem);
	}

	.edition {
		display: grid;
		justify-items: center;
		gap: 0.8rem;
		text-align: center;
		text-transform: uppercase;
	}

	.edition h2 {
		max-width: 18ch;
	}

	.edition img {
		width: clamp(5rem, 10vw, 9rem);
		aspect-ratio: 1;
		border-radius: 50%;
		object-fit: contain;
	}

	.points {
		grid-column: 1 / -1;
		justify-self: center;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.15rem;
	}

	.points button {
		display: grid;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
	}

	.points span {
		width: 0.55rem;
		height: 0.55rem;
		border: 2px solid currentColor;
		border-radius: 50%;
	}

	.points button[aria-pressed="true"] span {
		background: currentColor;
	}

	.archive-media {
		--page-width: 100rem;
		display: grid;
		gap: clamp(1.5rem, 4vw, 5rem);
	}

	.cover {
		width: auto;
		max-width: 100%;
		margin-inline: auto;
	}

	.gallery {
		position: relative;
	}

	.gallery img {
		width: 100%;
		aspect-ratio: 2;
		object-fit: cover;
	}

	.photo-controls {
		position: absolute;
		inset: 0 var(--page-gutter);
		display: flex;
		justify-content: space-between;
		align-items: center;
		pointer-events: none;
	}

	.photo-controls :global(.carousel-arrow),
	.photo-points {
		background: #020c25b8;
		color: #fff;
	}

	.photo-controls :global(.carousel-arrow) {
		--carousel-arrow-width: 2rem;
		pointer-events: auto;
	}

	.photo-points {
		position: absolute;
		bottom: 0.65rem;
		left: 50%;
		transform: translateX(-50%);
		padding-inline: 0.45rem;
	}

	figure {
		max-width: 56rem;
		margin-inline: auto;
	}

	blockquote {
		margin-block: 0.85rem 2rem;
		font-size: clamp(1.05rem, 0.8rem + 1vw, 2rem);
		font-weight: 650;
	}

	figcaption {
		text-align: right;
	}

	@media (max-width: 700px) {
		.gallery img {
			aspect-ratio: 1.15;
		}
	}
</style>

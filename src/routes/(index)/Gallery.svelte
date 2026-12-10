<script lang="ts">
	import garland from "$lib/assets/underparty/home/gallery-garland.webp";
	import photo1 from "$lib/assets/underparty/gallery/1.webp";
	import photo1Small from "$lib/assets/underparty/gallery/1-small.webp";
	import photo2 from "$lib/assets/underparty/gallery/2.webp";
	import photo2Small from "$lib/assets/underparty/gallery/2-small.webp";
	import photo3 from "$lib/assets/underparty/gallery/3.webp";
	import photo3Small from "$lib/assets/underparty/gallery/3-small.webp";
	import photo4 from "$lib/assets/underparty/gallery/4.webp";
	import photo4Small from "$lib/assets/underparty/gallery/4-small.webp";
	import photo5 from "$lib/assets/underparty/gallery/5.webp";
	import photo5Small from "$lib/assets/underparty/gallery/5-small.webp";
	import photo6 from "$lib/assets/underparty/gallery/6.webp";
	import photo6Small from "$lib/assets/underparty/gallery/6-small.webp";
	import photo7 from "$lib/assets/underparty/gallery/7.webp";
	import photo7Small from "$lib/assets/underparty/gallery/7-small.webp";
	import photo8 from "$lib/assets/underparty/gallery/8.webp";
	import photo8Small from "$lib/assets/underparty/gallery/8-small.webp";
	import photo9 from "$lib/assets/underparty/gallery/9.webp";
	import photo9Small from "$lib/assets/underparty/gallery/9-small.webp";
	import photo10 from "$lib/assets/underparty/gallery/10.webp";
	import photo10Small from "$lib/assets/underparty/gallery/10-small.webp";

	const photos = [
		{ full: photo1, small: photo1Small, width: 900, mobileColumns: 1 },
		{ full: photo2, small: photo2Small, width: 900, mobileColumns: 13 },
		{ full: photo3, small: photo3Small, width: 540, smallWidth: 437, mobileColumns: 1 },
		{ full: photo4, small: photo4Small, width: 900, columns: 2, mobileColumns: 1 },
		{ full: photo5, small: photo5Small, width: 900, mobileColumns: 6 },
		{ full: photo6, small: photo6Small, width: 540, mobileColumns: 7 },
		{ full: photo7, small: photo7Small, width: 900, columns: 3, mobileColumns: 1 },
		{ full: photo8, small: photo8Small, width: 900, mobileColumns: 1 },
		{ full: photo9, small: photo9Small, width: 900, mobileColumns: 13 },
		{ full: photo10, small: photo10Small, width: 900, mobileColumns: 1 },
	].map((photo, index) => ({ ...photo, alt: `Фотография UnderParty № ${index + 1}` }));
	const rows = [photos.slice(0, 3), photos.slice(3, 7), photos.slice(7)];
</script>

<section class="gallery-band" aria-labelledby="gallery-title">
	<svg class="clip-definitions" width="0" height="0" aria-hidden="true">
		<defs>
			<clipPath id="gallery-edge" clipPathUnits="objectBoundingBox">
				<path d="M-.007 0H1.007V.963C1.007 .963 .707 1.032 .412 .894C.137 .765 -.007 .594 -.007 .594Z" />
			</clipPath>
			<clipPath id="gallery-edge-mobile" clipPathUnits="objectBoundingBox">
				<path d="M-.679 0H1.683V.986C1.683 .986 .984 1.038 .297 .933C-.344 .835 -.679 .705 -.679 .705Z" />
			</clipPath>
		</defs>
	</svg>
	<div class="gallery">
		<h2 id="gallery-title" class="sr-only">Фотографии с фестиваля</h2>
		{#each rows as row, index (index)}
			<div class="row">
				{#each row as { full, small, width, smallWidth = 440, columns = 5, mobileColumns, alt } (full)}
					<img
						src={full}
						srcset={`${small} ${smallWidth}w, ${full} ${width}w`}
						sizes={`(max-width: 640px) ${Math.round((mobileColumns * 100) / 15)}vw, (max-width: 1920px) ${Math.round((columns * 100) / 15)}vw, ${columns * 128}px`}
						{alt}
						style:--columns={columns}
						style:--mobile-columns={mobileColumns}
						width="900"
						height="600"
						loading="lazy"
						decoding="async"
					/>
				{/each}
			</div>
		{/each}
	</div>
	<img src={garland} alt="" class="garland" width="1800" height="600" loading="lazy" decoding="async" />
</section>

<style>
	.gallery-band {
		position: relative;
		max-width: 120rem;
		margin-inline: auto;
		overflow-x: clip;
	}

	.gallery {
		display: grid;
		grid-template-rows: repeat(3, minmax(0, 1fr));
		aspect-ratio: 1920 / 1015;
		gap: clamp(1px, 0.18vw, 4px);
		background: var(--color-white);
		clip-path: url(#gallery-edge);
	}

	.clip-definitions {
		position: absolute;
	}

	.row {
		display: grid;
		grid-template-columns: repeat(15, minmax(0, 1fr));
		min-height: 0;
		gap: inherit;
	}

	.gallery img {
		grid-column: span var(--columns);
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.garland {
		/* These offsets keep the string on the clipped edge at each layout width. */
		position: absolute;
		inset: 55.6% auto auto -6.48%;
		width: 113.125%;
		max-width: none;
		transform: rotate(10.4deg);
		pointer-events: none;
	}

	@supports (animation-timeline: view()) and (view-timeline-name: --gallery-scroll) {
		@media (prefers-reduced-motion: no-preference) {
			.gallery-band {
				view-timeline: --gallery-scroll block;
			}

			.row {
				--scroll-offset: clamp(0.75rem, 2.1vw, 2.5rem);
				margin-inline: calc(-1 * var(--scroll-offset));
				animation: gallery-pan linear both;
				animation-duration: auto;
				animation-timeline: --gallery-scroll;
				animation-range: entry 0% exit 100%;
			}

			.row:nth-of-type(even) {
				animation-direction: reverse;
			}
		}
	}

	@keyframes gallery-pan {
		from {
			transform: translateX(var(--scroll-offset));
		}

		to {
			transform: translateX(calc(-1 * var(--scroll-offset)));
		}
	}

	@media (max-width: 640px) {
		.gallery {
			aspect-ratio: 390 / 632;
			clip-path: url(#gallery-edge-mobile);
		}

		.gallery img {
			grid-column: span var(--mobile-columns);
		}

		.garland {
			inset: 67.58% auto auto -81.45%;
			width: 263.67%;
		}
	}
</style>

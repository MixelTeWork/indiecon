<script lang="ts">
	import FestivalSprite from "./FestivalSprite.svelte";

	const {
		title,
		id,
		ribbon = false,
		sprite,
		art,
		left = false,
		level = "h2",
	}: {
		title: string;
		id?: string;
		ribbon?: boolean;
		sprite?: string;
		art?: { still: string; animated: string };
		left?: boolean;
		level?: "h1" | "h2";
	} = $props();
</script>

<div class="band" class:ribbon>
	<svelte:element this={level} {id} class="festival-band h2 pixel-outline">{title}</svelte:element>
	{#if art || sprite}
		<div class="decoration sm-hide" class:left class:sprite={!!sprite} aria-hidden="true">
			{#if art}
				<picture>
					<source media="(prefers-reduced-motion: no-preference)" srcset={art.animated} />
					<img src={art.still} alt="" loading="lazy" decoding="async" />
				</picture>
			{:else if sprite}
				<FestivalSprite name={sprite} />
			{/if}
		</div>
	{/if}
</div>

<style>
	.band {
		position: relative;
		max-width: 120rem;
		margin-inline: auto;
	}

	.festival-band {
		scroll-margin-top: calc(var(--header-height) + 1rem);
	}

	.ribbon {
		--ribbon-edge: clamp(4px, 0.47vw, 9px);
		--ribbon-notch: clamp(0px, (100vw - 600px) / 18, 3rem);
		--ribbon-cut: polygon(0 0, 100% 0, calc(100% - var(--ribbon-notch)) 50%, 100% 100%, 0 100%, var(--ribbon-notch) 50%);
		width: min(92%, 110.3125rem);
		margin-block: clamp(0.75rem, 1vw, 1.5rem);
		isolation: isolate;
		background: var(--theme-accent-border);
		clip-path: var(--ribbon-cut);
	}

	.ribbon .festival-band {
		background: transparent;
		border: 0;
		padding-block: 0.28em 0.34em;
		padding-inline: max(var(--ribbon-notch), 0.55rem);
	}

	.ribbon::before {
		content: "";
		position: absolute;
		z-index: -1;
		inset: var(--ribbon-edge) clamp(6px, 0.83vw, 16px);
		background: var(--theme-accent-bg);
		clip-path: var(--ribbon-cut);
	}

	.decoration {
		--sprite-size: clamp(9rem, 20.68vw, 24.8rem);
		position: absolute;
		right: 5.35%;
		bottom: max(-0.875rem, -0.73vw);
		pointer-events: none;
	}

	.decoration.left {
		right: auto;
		bottom: min(0.5625rem, 0.47vw);
		left: 6.15%;
	}

	.decoration.sprite {
		--sprite-size: clamp(10rem, 23.55vw, 28.25rem);
		right: 15%;
		bottom: max(-1.7rem, -1.42vw);
		transform: translateX(50%);
	}

	.decoration img {
		width: auto;
		height: var(--sprite-size);
		image-rendering: pixelated;
	}

	.band:has(.decoration) .festival-band {
		padding-inline: max(var(--page-gutter), 13%);
	}

	@media (min-width: 901px) {
		.band:not(.ribbon) .festival-band {
			padding-block: 0.5em 0.52em;
		}
	}

	@media (max-width: 900px) {
		.band:has(.decoration) .festival-band {
			padding-inline: var(--page-gutter);
		}
	}
</style>

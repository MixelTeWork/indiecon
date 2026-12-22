<script lang="ts">
	import { asset } from "$app/paths";
	import { festival } from "$lib/content/festival";
	import { onDestroy } from "svelte";

	const { name, playOnClick }: { name: string; playOnClick?: { character: string; durationMs: number } } = $props();
	const still = $derived(asset(`${festival.media}/sprites/${name}-still.webp`));
	const animated = $derived(asset(`${festival.media}/sprites/${name}.webp`));
	let activePlayback = $state<AbortController>();
	let playback = $state<string>();
	let playbackEnd: ReturnType<typeof setTimeout> | undefined;

	function stop() {
		activePlayback?.abort();
		activePlayback = undefined;
		clearTimeout(playbackEnd);
		if (playback) URL.revokeObjectURL(playback);
		playback = undefined;
	}

	async function togglePlayback() {
		if (activePlayback) {
			stop();
			return;
		}

		activePlayback = new AbortController();
		const { signal } = activePlayback;
		try {
			const response = await fetch(animated, { cache: "force-cache", signal });
			if (!response.ok) throw new Error("Sprite animation unavailable");
			const frames = await response.blob();
			if (signal.aborted) return;

			// A fresh URL also restarts the sequence in WebKit.
			playback = URL.createObjectURL(frames);
		} catch {
			if (!signal.aborted) stop();
		}
	}

	function scheduleStop(currentSrc: string | null) {
		if (currentSrc === playback && playOnClick) {
			playbackEnd = setTimeout(stop, playOnClick.durationMs);
		}
	}

	onDestroy(stop);
</script>

{#if playOnClick}
	<button
		type="button"
		aria-label={`${activePlayback ? "Остановить" : "Запустить"} анимацию ${playOnClick.character}`}
		onclick={togglePlayback}
	>
		<img
			src={playback ?? still}
			alt=""
			width="140"
			height="140"
			loading="lazy"
			decoding="async"
			onload={(event) => scheduleStop(event.currentTarget.getAttribute("src"))}
			onerror={(event) => {
				if (event.currentTarget.getAttribute("src") === playback) stop();
			}}
		/>
	</button>
{:else}
	<picture>
		<source media="(prefers-reduced-motion: no-preference)" srcset={animated} />
		<img src={still} alt="" width="140" height="140" loading="lazy" decoding="async" />
	</picture>
{/if}

<style>
	button,
	picture {
		width: var(--sprite-size, clamp(3.75rem, 14vw, 8.75rem));
	}

	button {
		display: grid;
		place-items: end center;
		min-width: 44px;
		min-height: 44px;
	}

	img {
		width: 100%;
		aspect-ratio: var(--sprite-aspect, 1);
		object-fit: contain;
		object-position: bottom;
		image-rendering: crisp-edges;
		image-rendering: pixelated;
	}
</style>

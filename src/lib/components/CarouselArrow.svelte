<script lang="ts">
	const { label, next = false, onclick }: { label: string; next?: boolean; onclick: () => void } = $props();
</script>

<button type="button" class="carousel-arrow" class:next aria-label={label} {onclick}>
	<svg viewBox="0 0 40 56" fill="none" aria-hidden="true">
		<path d="M37 3 4 28l33 25" stroke="currentColor" stroke-width="5" />
	</svg>
</button>

<style>
	button {
		--arrow-width: var(--carousel-arrow-width, clamp(2rem, 3.2vw, 3.875rem));
		flex: 0 0 max(44px, var(--arrow-width));
		display: grid;
		place-items: center;
		min-width: 44px;
		min-height: 44px;
	}

	svg {
		width: var(--arrow-width);
	}

	.next svg {
		transform: scaleX(-1);
	}
</style>

<script lang="ts">
	/* eslint-disable svelte/no-navigation-without-resolve */
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";

	const {
		children,
		size = 1,
		small = false,
		arrow = false,
		type = "button",
		href,
		class: className,
		...props
	}: HTMLButtonAttributes &
		HTMLAnchorAttributes & {
			size?: number;
			small?: boolean;
			arrow?: boolean;
		} = $props();
</script>

{#snippet content()}
	<span class="button-face">
		{@render children?.()}
		{#if arrow}
			<span aria-hidden="true">→</span>
		{/if}
	</span>
{/snippet}

{#if href}
	<a {href} {...props} style:--button-size={size} class={[className, "button", small && "small"]}>
		{@render content()}
	</a>
{:else}
	<button {type} {...props} style:--button-size={size} class={[className, "button", small && "small"]}>
		{@render content()}
	</button>
{/if}

<style>
	.button {
		--edge: 0.19em;
		--depth: 0.53em;
		--corner: 0.42em;
		--outline: var(--theme-button-outline-width, 0px);
		--button-ink: var(--theme-button-frame);
		--button-surface: var(--theme-button-outline);
		display: inline-block;
		max-width: 100%;
		color: var(--button-ink);
		font-family: var(--display-font);
		font-size: calc(clamp(1.5rem, 1.18rem + 0.7vw, 2.15rem) * var(--button-size));
		line-height: 1;
		text-align: center;
		overflow-wrap: anywhere;
	}

	.button-face {
		position: relative;
		isolation: isolate;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.6em;
		min-height: 44px;
		padding: 0.56em 1.14em calc(0.56em + var(--depth) + var(--outline));
		background: var(--button-surface);
		clip-path: polygon(0 0, 100% 0, 100% calc(100% - var(--corner)), calc(100% - var(--corner)) 100%, 0 100%);
	}

	.button-face::before,
	.button-face::after {
		content: "";
		position: absolute;
		pointer-events: none;
	}

	.button-face::before {
		z-index: -2;
		inset: var(--outline);
		background: var(--button-ink);
		clip-path: inherit;
	}

	.button-face::after {
		z-index: -1;
		inset: calc(var(--edge) + var(--outline)) calc(var(--edge) + var(--outline)) calc(var(--depth) + var(--outline));
		background: var(--button-surface);
	}

	.button:is(:hover, :focus-visible):not(:disabled) {
		--button-ink: var(--theme-button-outline);
		--button-surface: var(--theme-button-frame);
	}

	.button:active:not(:disabled) .button-face {
		transform: translateY(3px);
	}

	.button:disabled {
		opacity: 0.65;
		cursor: not-allowed;
	}

	.small .button-face {
		padding: 0.4em 0.7em calc(0.4em + var(--depth) + var(--outline));
	}
</style>

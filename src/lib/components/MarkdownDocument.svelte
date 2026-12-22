<script lang="ts">
	import type { Component, Snippet } from "svelte";
	import { getTitle } from "$lib/utils/getTtile";

	const { title, document: Document, children }: { title: string; document: Component; children?: Snippet } = $props();
</script>

<svelte:head>
	<title>{getTitle(title)}</title>
</svelte:head>

<div class="markdown">
	{@render children?.()}
	<Document />
</div>

<style>
	.markdown {
		width: 100%;
		max-width: 1024px;
		margin: 2rem auto 10rem;
		padding-inline: clamp(1rem, 5vw, 2rem);
		overflow-wrap: anywhere;
		line-height: 1.6;
	}
	.markdown :global(h1) {
		font-size: clamp(1.3rem, 5vw, 2rem);
		line-height: 1.25;
		text-align: center;
		font-weight: 700;
	}
	.markdown :global(h2) {
		font-size: clamp(1.2rem, 4vw, 1.5rem);
		line-height: 1.3;
		scroll-margin-top: calc(var(--header-height) + 1rem);
		font-weight: 600;
		margin-top: 1.5em;
	}
	.markdown :global(p) {
		margin-top: 1rem;
	}
	.markdown :global(h3) {
		margin-top: 1.25rem;
		font-weight: 700;
	}
	.markdown :global(a) {
		text-decoration: underline;
		text-underline-offset: 0.18em;
	}
	.markdown :global(ul) {
		list-style: disc;
		margin-left: 1em;
	}
	.markdown :global(ol) {
		list-style: decimal;
		margin-left: 1.5em;
	}
	.markdown :global(p + ul) {
		margin-left: 1.5em;
	}
	.markdown :global(strong) {
		font-weight: 700;
	}
</style>

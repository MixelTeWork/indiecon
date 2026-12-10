<script lang="ts">
	import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";
	import * as publicEnv from "$env/static/public";
	import "../app.css";
	import "$lib/fonts/fonts.css";
	import Header from "$lib/components/Header.svelte";
	import Footer from "$lib/components/Footer.svelte";
	import { asset, resolve } from "$app/paths";
	import { page } from "$app/state";
	import CookieBanner from "$lib/components/CookieBanner.svelte";
	import { setTitlePrefix } from "$lib/utils/getTtile";
	import { festival } from "$lib/content/festival";

	const { children } = $props();
	const publicBase = publicEnv.PUBLIC_BASE_URL || festival.domain;
	const url = $derived(new URL(page.url.pathname, publicBase).href);
	const title = `${festival.name} | ${festival.dates} ${festival.year} | ${festival.city}`;
	const description = festival.description.join(" ");
	setTitlePrefix(title);
	const img = new URL(asset(`${festival.media}/social.jpg`), publicBase).href;

	const queryClient = new QueryClient({
		defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity, retry: 2, retryDelay: 1000 } },
	});
</script>

<svelte:head>
	{#if page.route.id == "/quest"}
		<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, maximum-scale=1.0, user-scalable=0" />
	{:else}
		<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
	{/if}
	<link rel="icon" type="image/png" href={asset(`${festival.media}/icon.png`)} />
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={url} />
	<link href={resolve("/404")} />
	<!-- <meta name="theme-color" content="#a52a2a" /> -->

	<meta property="og:title" content={title} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={festival.name} />
	<meta property="og:image" content={img} />
	<meta property="og:url" content={url} />

	<meta property="og:description" content={description} />
	<meta property="og:locale" content="ru_RU" />

	<meta property="og:image:type" content="image/jpeg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />

	<meta name="twitter:site" content={url} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={img} />
</svelte:head>

<QueryClientProvider client={queryClient}>
	<div class="app">
		<a class="skip-link" href="#content">К содержимому</a>
		<Header />

		<main id="content">
			{@render children()}
		</main>

		<Footer />
	</div>
</QueryClientProvider>

<CookieBanner />

<style>
	.app {
		--header-height: calc(clamp(72px, 4.7vw, 90px) + var(--safe-area-top));
		display: flex;
		flex-direction: column;
		min-height: 100vh;

		@media screen and (width <= 900px) {
			--header-height: calc(64px + var(--safe-area-top));
		}
	}

	main {
		flex-grow: 1;
		padding-block-end: clamp(7.5rem, 14vw, 17rem);
	}

	.skip-link {
		position: fixed;
		z-index: 20;
		top: 0.75rem;
		left: 0.75rem;
		padding: 0.65rem 1rem;
		transform: translateY(-180%);
		background: var(--theme-main-bg);
		font-weight: 700;
	}

	.skip-link:focus {
		transform: none;
	}
</style>

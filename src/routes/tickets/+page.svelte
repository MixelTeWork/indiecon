<script lang="ts">
	import { getTitle } from "$lib/utils/getTtile";
	import Checkout from "./Checkout.svelte";
	import Button from "$lib/components/button/Button.svelte";
	import FestivalBand from "$lib/components/FestivalBand.svelte";
	import FestivalPageTitle from "$lib/components/FestivalPageTitle.svelte";
	import { festival } from "$lib/content/festival";
	import { salesConfiguration } from "$lib/api/sales";
	const { config, configError } = salesConfiguration;
</script>

<svelte:head>
	<title>{getTitle("Билеты")}</title>
</svelte:head>

<FestivalPageTitle title={config ? "Виды билетов" : "Билеты"} uppercase />

{#if config}
	<FestivalBand title="Выбери подходящий" />
	<Checkout {config} />
{:else}
	<div class="catalog-background">
		<div class="page-width section-space">
			<div class="borderedCard sales-status">
				{#if configError}
					<h2 class="h3">Онлайн-продажа временно недоступна</h2>
					<p>Попробуйте зайти позже.</p>
				{:else if festival.ticketsUrl}
					<h2 class="h3">Билеты в продаже</h2>
					<Button size={0.85} href={festival.ticketsUrl} target="_blank" rel="noopener noreferrer">Купить билет</Button>
				{:else}
					<h2 class="h3">Продажи ещё не открыты</h2>
					<p>О старте продаж сообщим в новостях фестиваля.</p>
					<Button size={0.85} href={festival.telegram} target="_blank" rel="noopener noreferrer">Новости фестиваля</Button>
				{/if}
			</div>
		</div>
	</div>
{/if}

<style>
	.sales-status {
		--bbm: 3;
		--theme-focus: #2452b1;
		display: grid;
		justify-items: center;
		gap: 0.9rem;
		max-width: 39rem;
		margin-inline: auto;
		padding: clamp(1.25rem, 3.2vw, 3rem);
		background: var(--color-white);
		color: var(--color-black);
		text-align: center;
	}

	.sales-status p {
		max-width: 32ch;
		color: var(--color-blue-muted);
	}
</style>

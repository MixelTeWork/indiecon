<script lang="ts">
	import { getTitle } from "$lib/utils/getTtile";
	import applicationArt from "$lib/assets/underparty/sections/applications.webp";
	import FestivalBand from "$lib/components/FestivalBand.svelte";
	import FestivalPageTitle from "$lib/components/FestivalPageTitle.svelte";
	import FestivalCards from "$lib/components/FestivalCards.svelte";
	import { applications } from "$lib/content/festival";

	const cards = applications.map((item) => ({ ...item, image: item.image ?? applicationArt }));
</script>

<svelte:head>
	<title>{getTitle("Наборы")}</title>
</svelte:head>

<FestivalPageTitle title="Наборы" />

<section aria-labelledby="applications-title">
	<FestivalBand id="applications-title" title="Записывайся" sprite="recruitment" />
	<div class="page-width section-space cards">
		<FestivalCards items={cards} label="наборы" columns={2} action="Подать заявку" unavailable="Приём заявок ещё не открыт" />
	</div>
</section>

<style>
	.cards {
		--page-width: 95rem;
		--card-image-ratio: 1.89;
		--card-image-fit: contain;
	}
</style>

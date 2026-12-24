<script lang="ts">
	import FestivalBand from "$lib/components/FestivalBand.svelte";
	import FestivalPageTitle from "$lib/components/FestivalPageTitle.svelte";
	import { getTitle } from "$lib/utils/getTtile";
</script>

<svelte:head>
	<title>{getTitle("Голосование")}</title>
</svelte:head>

<FestivalPageTitle title="Голосование" />
<section aria-labelledby="vote-title">
	<FestivalBand id="vote-title" title="Скоро тут будет крутая игра!" />
</section>

<style>
	section {
		text-wrap: balance;
	}
</style>

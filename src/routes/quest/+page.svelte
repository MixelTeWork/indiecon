<script lang="ts">
	import ContentPlaceholder from "$lib/components/ContentPlaceholder.svelte";
	import FestivalBand from "$lib/components/FestivalBand.svelte";
	import FestivalPageTitle from "$lib/components/FestivalPageTitle.svelte";
	import { getTitle } from "$lib/utils/getTtile";
</script>

<svelte:head>
	<title>{getTitle("Голосование")}</title>
</svelte:head>

<FestivalPageTitle title="Голосование" />
<section aria-labelledby="vote-title">
	<FestivalBand id="vote-title" title="Поделись голосом" />
	<div class="page-width section-space inactive-vote">
		<ContentPlaceholder text="Голосование пока не открыто." />
	</div>
</section>

<style>
	.inactive-vote {
		min-height: clamp(15rem, 27vw, 36rem);
	}
</style>

<script lang="ts">
	import scheduleAnimation from "$lib/assets/underparty/sections/schedule-animated.webp";
	import scheduleArt from "$lib/assets/underparty/sections/schedule.webp";
	import Contacts from "$lib/components/Contacts.svelte";
	import FestivalBand from "$lib/components/FestivalBand.svelte";
	import FestivalGuests from "$lib/components/FestivalGuests.svelte";
	import FestivalPageTitle from "$lib/components/FestivalPageTitle.svelte";
	import { getTitle } from "$lib/utils/getTtile";
	import MapSoon from "./MapSoon.svelte";
	import TimeTableSoon from "./TimeTableSoon.svelte";
	// import Map from "./Map.svelte";
	// import TimeTableLive from "./TimeTableLive.svelte";
</script>

<svelte:head>
	<title>{getTitle("Информация")}</title>
</svelte:head>

<FestivalPageTitle title="Информация" striped sprite="dog" />

<section aria-labelledby="guests">
	<FestivalBand id="guests" title="Спецгости" ribbon />
	<div class="page-width section-space guests">
		<FestivalGuests showDescriptions />
	</div>
</section>

<section aria-labelledby="schedule">
	<FestivalBand id="schedule" title="Расписание" art={{ still: scheduleArt, animated: scheduleAnimation }} left />
	<TimeTableSoon />
	<!-- <TimeTableLive festId={...} title="Главная сцена" /> -->
</section>

<MapSoon />
<!-- <Map /> -->

<Contacts />

<style>
	.guests {
		--page-width: 86rem;
	}
</style>

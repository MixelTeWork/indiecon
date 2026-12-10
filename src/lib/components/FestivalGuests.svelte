<script lang="ts">
	import { guests } from "$lib/content/festival";
	import FestivalCards from "./FestivalCards.svelte";
	import GuestPlaceholder from "./GuestPlaceholder.svelte";

	const { showDescriptions = false }: { showDescriptions?: boolean } = $props();
</script>

{#if guests.length}
	<FestivalCards items={guests} label="гости" {showDescriptions} />
{:else}
	<GuestPlaceholder />
{/if}

<script lang="ts">
	import { guestPlaceholders } from "$lib/content/festival";
	import FestivalCards from "./FestivalCards.svelte";

	const cards = Array.from({ length: 12 }, (_, slot) => ({
		title: "???",
		description: "",
		image: guestPlaceholders[slot % guestPlaceholders.length],
	}));
</script>

<FestivalCards items={cards} label="гости" hoverCaption="Скоро тут появится кто-то очень крутой" />

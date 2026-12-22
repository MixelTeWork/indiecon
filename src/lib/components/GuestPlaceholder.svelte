<script lang="ts">
	import FestivalCards from "./FestivalCards.svelte";

	const cards = Array.from({ length: 12 }, () => ({
		title: "???",
		description: "",
	}));
</script>

<FestivalCards items={cards} label="гости" placeholder="?" hoverCaption="Скоро тут появится кто-то очень крутой" />

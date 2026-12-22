<script lang="ts">
	import Contacts from "$lib/components/Contacts.svelte";
	import FestivalBand from "$lib/components/FestivalBand.svelte";
	import { getTitle } from "$lib/utils/getTtile";
	import logo from "./logo.svg";
	import Organizers from "./Organizers.svelte";
</script>

<svelte:head>
	<title>{getTitle("О нас")}</title>
</svelte:head>

<div class="hero">
	<img src={logo} alt="Determination Event Team" />
</div>
<FestivalBand title="Организаторы" level="h1" />

<p class="page-width section-space intro">
	Наша команда — это совершенно разные люди, объединённые общей страстью — независимым творчеством. Мы очень хотим продвигать его и
	создавать сами. В нашей команде очень много людей, от организаторов до большой команды волонтёров, и на этой странице мы хотим познакомить
	вас лишь с малой частью участников.
</p>

<Organizers />
<Contacts team />

<style>
	.hero {
		display: grid;
		place-items: center;
		max-width: 120rem;
		min-height: clamp(11rem, 27vw, 30rem);
		margin-inline: auto;
		background: linear-gradient(to right, #b5ff00 25%, #c11fe3 25% 50%, #ffec00 50% 75%, #020202 75%);
	}

	.hero img {
		width: min(74%, 76rem);
	}

	.intro {
		max-width: 62rem;
		font-weight: 700;
		text-align: center;
	}
</style>

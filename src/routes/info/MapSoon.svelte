<script lang="ts">
	import Button from "$lib/components/button/Button.svelte";
	import { festival } from "$lib/content/festival";
	import { textWave } from "$lib/utils/textWave";

	const mapUrl = `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${festival.city}, ${festival.address}`)}`;
</script>

<section class="map" aria-labelledby="map">
	<div class="page-width details">
		<h2 id="map" class="h2">Карта фестиваля</h2>
		<p use:textWave>План площадки ещё готовится.</p>
		<div class="venue">
			<p>{festival.dates} {festival.year} · {festival.age}</p>
			<p>{festival.venue}, {festival.city}, {festival.address}</p>
			<Button href={mapUrl} target="_blank" rel="noopener noreferrer">Открыть на карте</Button>
		</div>
	</div>
</section>

<style>
	.map {
		display: grid;
		place-items: center;
		min-height: clamp(20rem, 42vw, 55rem);
		padding-block: var(--section-gap);
		background: #6893ff;
		color: #020c25;
		clip-path: polygon(0 clamp(0px, -32px + 4vw, 64px), 100% 0, 100% 100%, 0 100%);
		text-align: center;
	}

	.details {
		display: grid;
		justify-items: center;
		gap: 1.15rem;
	}

	h2 {
		text-transform: uppercase;
	}

	.venue {
		display: grid;
		justify-items: center;
		gap: 0.6rem;
	}

	.venue p:first-child {
		font-weight: 700;
	}

	.venue :global(.button) {
		margin-top: 0.8rem;
	}
</style>

<script lang="ts">
	import { resolve } from "$app/paths";
	import frisk from "$lib/assets/underparty/home/guest-frisk.webp";
	import Button from "$lib/components/button/Button.svelte";
	import FestivalGuests from "$lib/components/FestivalGuests.svelte";
	import FestivalSprite from "$lib/components/FestivalSprite.svelte";
</script>

<section aria-labelledby="guest-banner">
	<div class="sprites sm-hide">
		<!-- Keep playback durations in sync with the frame delays in the WebP files. -->
		<FestivalSprite name="alphys" playOnClick={{ character: "Альфис", durationMs: 6200 }} />
		<img class="frisk" src={frisk} alt="" width="136" height="204" loading="lazy" decoding="async" />
		<div class="sans"><FestivalSprite name="sans" playOnClick={{ character: "Санса", durationMs: 3050 }} /></div>
	</div>
	<h2 id="guest-banner" class="festival-band h2 pixel-outline">Анонс спецгостей</h2>
	<div class="page-width section-space guests">
		<div class="festival-feature">
			<div>
				<h3 class="h2">Анонс спецгостей</h3>
				<p>
					Наше мероприятие — это в первую очередь люди, увлечённые своим делом! Познакомьтесь с теми, с кем мы бок о бок проведём этот, как
					мы надеемся, запоминающийся ивент!
				</p>
			</div>
			<Button size={1.12} href={resolve("/info") + "#guests"} data-sveltekit-reload>Спецгости</Button>
		</div>

		<FestivalGuests />
	</div>
</section>

<style>
	.sprites {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		place-items: end center;
		width: min(81.5%, 97.8rem);
		margin-inline: auto;
		top: clamp(0.5rem, 1.15vw, 1.4rem);
		--sprite-size: clamp(5.5rem, 10.6vw, 12.7rem);
	}

	.frisk {
		width: clamp(4rem, 7.05vw, 8.4375rem);
		image-rendering: pixelated;
	}

	.sans {
		--sprite-size: clamp(6.6rem, 12.5vw, 15rem);
		--sprite-aspect: 160 / 144;
		position: relative;
		top: clamp(0.33rem, 0.62vw, 0.75rem);
	}

	@media (min-width: 901px) {
		.festival-band {
			padding-block: 0.36em 0.43em;
		}
	}

	.guests {
		--page-width: 86rem;
	}

	.festival-feature {
		margin-bottom: var(--section-gap);
	}

	h3 {
		max-width: 13ch;
		text-transform: uppercase;
	}

	@media (max-width: 700px) {
		.festival-feature {
			gap: clamp(3rem, 17vw, 5rem);
		}

		h3 {
			margin-inline: auto;
		}

		.festival-feature p {
			max-width: 18rem;
		}
	}
</style>

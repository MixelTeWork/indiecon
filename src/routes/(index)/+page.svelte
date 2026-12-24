<script lang="ts">
	import { resolve } from "$app/paths";
	import Button from "$lib/components/button/Button.svelte";
	import FestivalSprite from "$lib/components/FestivalSprite.svelte";
	import SocialButtons from "$lib/components/SocialButtons.svelte";
	import { applications, festival } from "$lib/content/festival";
	import Gallery from "./Gallery.svelte";
	import Guests from "./Guests.svelte";
	import Hero from "./hero/Hero.svelte";
	import Organizers from "./Organizers.svelte";
	import PastFestivals from "./past_festivals/PastFestivals.svelte";

	const applicationsOpen = applications.some((item) => item.href);
</script>

<Hero />

<section class="page-width section-space intro" aria-labelledby="intro-title">
	<div class="intro-sprite sm-hide" aria-hidden="true">
		<div class="dark-hide"><FestivalSprite name="frisk" /></div>
		<div class="light-hide"><FestivalSprite name="kris" /></div>
	</div>
	<div class="festival-feature">
		<div>
			<h2 id="intro-title" class="h2">{festival.name}</h2>
			<div class="description">
				{#each festival.description as paragraph (paragraph)}
					<p>{paragraph}</p>
				{/each}
			</div>
		</div>
		<Button size={1.12} href={resolve("/info")}>Информация</Button>
	</div>
	<div class="festival-details lg-hide">
		<p>{festival.year} г.<br />{festival.dates}</p>
		<p>{festival.city}, {festival.venue}<br />{festival.address}</p>
		<SocialButtons />
	</div>
</section>

<section class="page-width applications" aria-labelledby="applications-title">
	<div class="festival-feature">
		<div>
			<h2 id="applications-title" class="h2 pixel-outline">{applicationsOpen ? "Наборы открыты" : "Наборы на фестиваль"}</h2>
			<div class="description">
				<p>Хотите представить свои работы на маркете или поучаствовать в косплее?</p>
				{#if applicationsOpen}<p>Тогда скорее подавайте заявки!</p>{/if}
			</div>
		</div>
		<Button size={1.12} href={resolve("/applications")}>{applicationsOpen ? "Подать заявку" : "К наборам"}</Button>
	</div>
</section>

<Gallery />

<section class="page-width section-space festival-feature tickets" aria-labelledby="tickets-title">
	<div>
		<h2 id="tickets-title" class="h2">{festival.ticketsUrl ? "Билеты уже в продаже" : "Билеты на фестиваль"}</h2>
		<p>
			{festival.ticketsUrl
				? "Не упустите возможность попасть на мероприятие, купив билет уже сейчас! Предупреждаем, билеты ограничены!"
				: "В разделе «Билеты» можно узнать о видах билетов и статусе продаж."}
		</p>
	</div>
	<Button size={1.12} href={resolve("/tickets")}>К билетам</Button>
</section>

<Guests />
<PastFestivals />
<Organizers />

<style>
	.intro {
		position: relative;
	}

	.intro h2,
	.tickets h2 {
		text-transform: uppercase;
	}

	.intro-sprite {
		--sprite-size: clamp(8rem, 18.5vw, 22.25rem);
		position: absolute;
		inset: auto auto clamp(1.5rem, 2.2vw, 2.65rem) 0;
		width: 21%;
		display: grid;
		justify-content: center;
		pointer-events: none;
	}

	.intro-sprite .light-hide {
		--sprite-size: clamp(8rem, 16vw, 19.25rem);
	}

	.tickets h2 {
		max-width: 13ch;
	}

	.applications {
		--step: clamp(12px, 2.08vw, 40px);
		--edge: clamp(5px, 0.47vw, 9px);
		position: relative;
		isolation: isolate;
		display: grid;
		align-items: center;
		min-height: clamp(13.5rem, 16.3vw, 19.5625rem);
		margin-bottom: clamp(2rem, 2.8vw, 3.4rem);
		padding: 2rem clamp(1.4rem, 13.95vw, 16.75rem);
		background: var(--theme-accent-border);
		color: var(--theme-accent-text);
	}

	.applications,
	.applications::before {
		clip-path: polygon(
			var(--step) 0,
			calc(100% - var(--step)) 0,
			calc(100% - var(--step)) var(--step),
			100% var(--step),
			100% calc(100% - var(--step)),
			calc(100% - var(--step)) calc(100% - var(--step)),
			calc(100% - var(--step)) 100%,
			var(--step) 100%,
			var(--step) calc(100% - var(--step)),
			0 calc(100% - var(--step)),
			0 var(--step),
			var(--step) var(--step)
		);
	}

	.applications::before {
		position: absolute;
		z-index: -1;
		inset: var(--edge);
		background: var(--theme-accent-bg);
		content: "";
	}

	.applications h2 {
		text-transform: uppercase;
		font-size: clamp(2.5rem, 0.9rem + 4.35vw, 6rem);
	}

	.description {
		margin-top: 1.05rem;
	}

	.description p {
		max-width: 37.5rem;
		margin-top: 0;
	}

	.applications .description p {
		max-width: 36rem;
	}

	.festival-details {
		--social-gap: clamp(1.25rem, 8vw, 2.25rem);
		display: grid;
		justify-items: center;
		gap: clamp(1.75rem, 6.2vw, 3rem);
		margin-top: clamp(5rem, 28vw, 7.5rem);
		text-align: center;
		font-weight: 700;
	}

	.festival-details::before {
		content: "";
		width: 5.5rem;
		border-top: 1px solid var(--theme-border);
	}

	@media (min-width: 901px) {
		.intro {
			width: min(100%, 120rem);
			padding-block: clamp(4rem, 6.6vw, 7.9rem) clamp(3rem, 4.65vw, 5.55rem);
		}

		.intro > .festival-feature {
			margin-inline: auto;
		}

		.applications {
			width: min(90.5%, 108.625rem);
		}

		.applications > .festival-feature {
			width: 100%;
		}
	}

	@media (max-width: 900px) {
		.intro {
			padding-block: clamp(3.75rem, 17vw, 6rem);
		}

		.intro > .festival-feature {
			width: min(100%, 30rem);
			grid-template-columns: 1fr;
			justify-items: center;
			gap: clamp(2.75rem, 20vw, 5.6rem);
			text-align: center;
		}

		.intro p {
			font-weight: 700;
		}

		.intro h2 {
			font-size: clamp(2.6rem, 12.4vw, 4.2rem);
		}

		.intro .description p {
			max-width: min(100%, 20rem);
			margin-inline: auto;
		}
	}

	@media (max-width: 700px) {
		.intro {
			padding-bottom: clamp(6.75rem, 34.5vw, 9rem);
		}

		.applications {
			width: calc(100% - 2 * clamp(12px, 3.85vw, 24px));
			min-height: 26.2rem;
			margin-bottom: 2rem;
			padding: 2.5rem clamp(1.3rem, 7.7vw, 3rem) 3.25rem;
		}

		.applications h2 {
			font-size: clamp(2.35rem, 13.4vw, 3.75rem);
			line-height: 1.28;
		}

		.applications .description p {
			max-width: 15.25rem;
			margin-inline: auto;
		}

		.tickets {
			gap: clamp(3rem, 16vw, 5rem);
			padding-block: clamp(3.5rem, 17vw, 5rem);
		}

		.tickets h2 {
			margin-inline: auto;
		}
	}
</style>

<script lang="ts">
	import FestivalPageTitle from "$lib/components/FestivalPageTitle.svelte";
	import FestivalSprite from "$lib/components/FestivalSprite.svelte";
	import { getTitle } from "$lib/utils/getTtile";
	import FestivalsCarousel from "./FestivalsCarousel.svelte";

	const editions = [
		{
			year: 2023,
			title: "UnderParty",
			name: "Алина Нигматуллина",
			review:
				"Это было самое ламповое и милое мероприятие из всех что я когда либо посещала! Мне очень не хотелось что бы это всё кончалось. Слов нет, что бы выразить мою благодарность организатором и волонтёрам! Я уже сейчас бы купила билет на следующую Underparty!",
		},
		{
			year: 2024,
			coverHeight: 889,
			title: "UnderParty",
			name: "Рыжее Создание",
			review:
				"Вчера было андеррайти,было так лампово и весело🥰 я была в прекрасной голубичной булочке(по нормальному блу санс) всё было просто шикарно^^ добрые люди, шикарные косплеи, прекрасные выступления и шикарный мерч🥰",
		},
		{
			year: 2025,
			coverHeight: 889,
			title: "UnderParty Multiverse",
			name: "Лера Злобина",
			review: "Это было ОГНИЩЕЕЕЕ!!!🔥🔥🔥 Спасибо огромное за яркие впечатления!!!💫✨ Просто нечто, шикарнейшее мероприятие!!!",
		},
		{
			year: 2026,
			coverHeight: 768,
			title: "UnderParty Deltarune Event",
			name: "Spamton Big Shot",
			review:
				"Мой первый фестиваль, где я чувствовала себя как дома. 🥰🥰 Супер-вайб, кайфовые люди, классное оформление локации, хорошие организаторы, прикольный мерч, цены на билеты достаточно демократичные, всё 10/10, буду приходить ещё!!! 😍",
		},
	];
</script>

<svelte:head>
	<title>{getTitle("Прошедшие фестивали")}</title>
</svelte:head>

<FestivalPageTitle title="Прошедшие фестивали" striped />

<section class="intro" aria-labelledby="archive-intro">
	<div class="page-width section-space festival-feature">
		<div>
			<h2 id="archive-intro" class="h2">А какие<br />фестивали были?</h2>
			<p>Первый Underparty прошёл в 2022 году и за это время мы выросли из небольшой сходки до полноценного большого фестиваля!</p>
		</div>
		<div class="sm-hide" aria-hidden="true"><FestivalSprite name="toriel" /></div>
	</div>
</section>

<FestivalsCarousel {editions} />

<style>
	.intro {
		--sprite-size: clamp(12rem, 21.8vw, 26.125rem);
		background: var(--theme-band-bg);
	}

	:global(.dark) .intro {
		background: var(--theme-primary-bg);
	}

	h2 {
		text-transform: uppercase;
	}

	@media (min-width: 901px) {
		.festival-feature {
			max-width: none;
			width: min(81%, 97.2rem);
			padding-inline-start: min(9.2vw, 11rem);
		}
	}
</style>

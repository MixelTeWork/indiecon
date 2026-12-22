<script lang="ts">
	import { resolve } from "$app/paths";
	import confetti from "$lib/assets/underparty/home/past-confetti.svg";
	import confettiMobile from "$lib/assets/underparty/home/past-confetti-mobile.webp";
	import garland from "$lib/assets/underparty/home/review-garland.webp";
	import review from "$lib/assets/underparty/home/review.webp";
	import reviewMobile from "$lib/assets/underparty/home/review-mobile.webp";
	import Button from "$lib/components/button/Button.svelte";
	import FestivalSprite from "$lib/components/FestivalSprite.svelte";
</script>

<section aria-labelledby="past-title">
	<div class="review-photo">
		<svg width="0" height="0" aria-hidden="true">
			<defs>
				<clipPath id="review-photo-edge" clipPathUnits="objectBoundingBox">
					<path d="M0 0C.3 .061 .68 .067 1 .012V1H0Z" />
				</clipPath>
			</defs>
		</svg>
		<img class="garland" src={garland} alt="" width="1800" height="600" loading="lazy" decoding="async" />
		<picture>
			<source media="(max-width: 700px)" srcset={reviewMobile} width="390" height="333" />
			<img
				class="portrait"
				src={review}
				alt="Участники фестиваля стоят в обнимку на сцене"
				width="1800"
				height="968"
				loading="lazy"
				decoding="async"
			/>
		</picture>
	</div>

	<figure class="page-width section-space review">
		<time datetime="2025-08-12">12.08.2025</time>
		<div class="review-sprite sm-hide" aria-hidden="true">
			<div class="dark-hide"><FestivalSprite name="susie-light" /></div>
			<div class="light-hide"><FestivalSprite name="susie" /></div>
		</div>
		<figcaption>
			<p>Отзыв:</p>
			<blockquote>
				«Лучший фест среди всех, что я посещал. Спасибо, что продолжаете торжество. Именно здесь каждый может продемонстрировать свою любовь
				к инди-играм, анимации, музыке, косплею».
			</blockquote>
			<p class="author">Владимир Варлапов</p>
		</figcaption>
	</figure>

	<div class="promo section-space" style:--confetti={`url("${confetti}")`} style:--confetti-mobile={`url("${confettiMobile}")`}>
		<div class="page-width festival-feature">
			<div>
				<h2 id="past-title" class="h2">Прошедшие фестивали</h2>
				<p>
					Мы проводим мероприятия далеко не в первый раз, но с каждым разом всё больше растём и развиваемся! Про наши предыдущие ивенты вы
					можете узнать в соответствующем разделе!
				</p>
			</div>
			<Button size={1.12} href={resolve("/past_festivals")}>Как это было</Button>
		</div>
	</div>
</section>

<style>
	.review-photo {
		position: relative;
		max-width: 120rem;
		margin-inline: auto;
		overflow-x: clip;
	}

	.review-photo svg {
		position: absolute;
	}

	.portrait {
		width: 100%;
	}

	.garland {
		position: absolute;
		z-index: 1;
		inset: 0 auto auto -3.33%;
		width: 113.125%;
		max-width: none;
		transform: translateY(-28.9%);
		pointer-events: none;
	}

	.review {
		position: relative;
		padding-block: clamp(2.5rem, 7vw, 8rem) clamp(2.5rem, 5.2vw, 6.25rem);
	}

	time {
		display: block;
		font-family: var(--display-font);
		font-size: clamp(0.875rem, 1.5vw, 1.8rem);
	}

	.review-sprite {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.review-sprite > div {
		--sprite-size: clamp(8rem, 17.65vw, 21.1875rem);
		position: absolute;
		inset: auto auto 0 1.45%;
	}

	.review-sprite > .dark-hide {
		--sprite-size: clamp(7rem, 12.19vw, 14.625rem);
		--sprite-aspect: 136 / 216;
		inset: auto auto max(-0.7rem, -0.57vw) 4.17%;
	}

	figcaption,
	time {
		width: min(100% - 2 * var(--page-gutter), var(--page-width));
		margin-inline: auto;
	}

	blockquote {
		margin-block: 0.7rem 2rem;
		font-size: clamp(1.05rem, 0.7rem + 1.65vw, 2.7rem);
		font-weight: 600;
		line-height: 1.2;
	}

	.author {
		text-align: right;
	}

	.promo {
		display: grid;
		align-items: center;
		min-height: min(36.85vw, 44.25rem);
		background: var(--theme-feature-bg) var(--confetti) no-repeat;
		background-position: calc(50% + min(1.18vw, 1.42rem)) max(-8.44vw, -10.125rem);
		background-size: min(95.27vw, 114.32rem) auto;
		color: var(--color-white);
	}

	.promo p {
		text-shadow: 0 1px 3px var(--color-black);
	}

	h2 {
		max-width: 13ch;
		text-transform: uppercase;
	}

	@media (min-width: 901px) {
		.review {
			width: min(100%, 120rem);
		}

		time {
			position: absolute;
			inset: clamp(2rem, 3.3vw, 4rem) auto auto 5.26%;
			width: auto;
		}

		figcaption > p {
			font-size: clamp(1rem, 1.75vw, 2.1rem);
		}

		blockquote {
			margin-block: clamp(1rem, 2.35vw, 2.8rem) clamp(1.5rem, 6.65vw, 8rem);
		}
	}

	@media (max-width: 900px) {
		figcaption,
		time {
			width: 100%;
		}
	}

	@media (max-width: 700px) {
		.portrait {
			clip-path: url(#review-photo-edge);
		}

		.garland {
			inset-inline-start: -77.69%;
			width: 264.62%;
			transform: translateY(-48%);
		}

		.review {
			padding-block: 2rem 1.65rem;
		}

		time {
			display: none;
		}
	}

	@media (max-width: 1023px) {
		.promo {
			min-height: clamp(25rem, 151vw, 38rem);
			padding-block: clamp(2.5rem, 12vw, 3rem) clamp(3.5rem, 17vw, 5rem);
			background-image: var(--confetti-mobile);
			/* Keep the clear area below the middle row of confetti as the artwork is cropped. */
			background-position: center 70%;
			background-size: cover;
		}

		.promo .festival-feature {
			width: min(76%, 22rem);
			align-self: stretch;
			align-content: space-between;
			grid-template-columns: minmax(0, 1fr);
			justify-items: center;
		}

		.promo .festival-feature > div {
			width: 100%;
			text-align: left;
		}

		h2 {
			max-width: none;
			font-size: clamp(1.875rem, 9.2vw, 3.75rem);
			overflow-wrap: normal;
		}

		.promo p {
			max-width: 17.5rem;
		}
	}
</style>

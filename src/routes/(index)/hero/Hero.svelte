<script lang="ts">
	import balloonRed from "$lib/assets/underparty/hero/balloon-red.webp";
	import balloonYellow from "$lib/assets/underparty/hero/balloon-yellow.webp";
	import confetti from "$lib/assets/underparty/hero/confetti.webp";
	import garland from "$lib/assets/underparty/hero/garland.webp";
	import left from "$lib/assets/underparty/hero/left.webp";
	import leftCenter from "$lib/assets/underparty/hero/left-center.webp";
	import logoDark from "$lib/assets/underparty/hero/logo-dark.webp";
	import logoLight from "$lib/assets/underparty/hero/logo-light.webp";
	import right from "$lib/assets/underparty/hero/right.webp";
	import rightCenter from "$lib/assets/underparty/hero/right-center.webp";
	import { festival } from "$lib/content/festival";

	function image(url: string) {
		return `url("${url}")`;
	}
</script>

<section class="hero" aria-labelledby="festival-name">
	<div class="garland" style:--image={image(garland)} aria-hidden="true"></div>
	<div class="confetti" style:--image={image(confetti)} aria-hidden="true"></div>
	<div class="balloon left-balloon" style:--image={image(balloonYellow)} aria-hidden="true"></div>
	<div class="balloon right-balloon" style:--image={image(balloonRed)} aria-hidden="true"></div>
	<div class="character left-center" style:--image={image(leftCenter)} aria-hidden="true"></div>
	<div class="character left" style:--image={image(left)} aria-hidden="true"></div>
	<div class="character right-center" style:--image={image(rightCenter)} aria-hidden="true"></div>
	<div class="character right" style:--image={image(right)} aria-hidden="true"></div>

	<div class="details">
		<div class="when">
			<p><span aria-hidden="true">{festival.shortDates}</span><span class="sr-only">{festival.dates} {festival.year} года</span></p>
			<p>{festival.venue}</p>
		</div>
		<h1 id="festival-name" class="festival-logo" style:--logo-light={image(logoLight)} style:--logo-dark={image(logoDark)}>
			<span class="sr-only">{festival.name}</span>
		</h1>
		<p class="age">{festival.age}</p>
	</div>
</section>

<style>
	.hero {
		position: relative;
		isolation: isolate;
		container-type: inline-size;
		min-height: clamp(31rem, 50.9vw, 61rem);
		max-width: 120rem;
		margin-inline: auto;
		overflow: hidden;
	}

	.details {
		position: absolute;
		inset: 0;
		z-index: 1;
		text-align: center;
		font-family: var(--display-font);
		font-size: clamp(1.9rem, 1.15rem + 1.1vw, 2.45rem);
		line-height: 1;
	}

	.when,
	.age,
	.festival-logo {
		position: absolute;
		left: 50%;
		transform: translateX(-50%);
	}

	.when {
		top: 21%;
		width: max-content;
		max-width: calc(100% - 2rem);
	}

	.when p + p {
		margin-top: 0.3em;
	}

	.age {
		top: 88%;
	}

	.festival-logo {
		top: 34.5%;
		width: min(42%, 48rem);
		aspect-ratio: 2 / 1;
		background: var(--logo-light) center / contain no-repeat;
	}

	:global(.dark) .festival-logo {
		background-image: var(--logo-dark);
	}

	.character,
	.balloon,
	.garland,
	.confetti {
		position: absolute;
		pointer-events: none;
		background: var(--image) center / contain no-repeat;
	}

	.garland {
		inset: -1.4cqw auto auto -0.83%;
		width: 99.4%;
		aspect-ratio: 1500 / 178;
	}

	.confetti {
		inset: 0;
		background-size: 100% auto;
		background-position: left 1.46cqw top -0.78cqw;
	}

	.balloon {
		background-size: 100% 100%;
	}

	.left-balloon {
		top: 0;
		left: -0.83%;
		width: 26%;
		aspect-ratio: 410 / 325;
	}

	.right-balloon {
		top: 1.04cqw;
		right: 0;
		width: 27.8%;
		aspect-ratio: 410 / 274;
	}

	.character {
		bottom: 0;
		background-size: 100% 100%;
	}

	.left {
		bottom: -0.57cqw;
		left: 1.46%;
		width: 24.84%;
		aspect-ratio: 427 / 640;
	}

	.left-center {
		bottom: -1.69cqw;
		left: 22.68%;
		width: 16.04%;
		aspect-ratio: 254 / 320;
		transform: rotate(7.6deg);
	}

	.right-center {
		left: 60.94%;
		width: 18.44%;
		aspect-ratio: 291 / 334;
	}

	.right {
		bottom: -4.9cqw;
		right: 0;
		width: 24.8%;
		aspect-ratio: 467 / 640;
	}

	@media (max-width: 700px) {
		.hero {
			min-height: clamp(31rem, 172.3vw, 48rem);
		}

		.details {
			font-size: clamp(1.5rem, 6.8vw, 2.35rem);
		}

		.when {
			top: 14.5%;
		}

		.festival-logo {
			top: 36.3%;
			width: min(90%, 32rem);
		}

		.age {
			top: auto;
			bottom: 4.3%;
		}

		.left {
			bottom: 0;
			left: 1.28%;
			width: min(43.85%, 18rem);
		}

		.right {
			bottom: 0;
			right: -1.8%;
			width: min(46.4%, 19rem);
		}

		.left-center,
		.right-center {
			display: none;
		}

		.left-balloon {
			top: 21.7%;
			left: 1.28%;
			width: min(29%, 11rem);
			transform: scaleX(-1);
		}

		.right-balloon {
			top: 13.8%;
			right: -26.4%;
			width: 49.75%;
			transform: scaleX(-1);
		}

		.garland {
			inset: -7.7cqw auto auto -88.2%;
			width: 266%;
		}

		.confetti {
			background-image: var(--image), var(--image);
			background-size: 322% auto;
			background-position:
				left -110.77cqw top 4.62cqw,
				left -233.85cqw top 67.95cqw;
		}
	}
</style>

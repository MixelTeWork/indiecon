<script>
	import * as photos from "$lib/content/organizerPhotos";

	const organizers = [
		{
			name: "ANDREY LIPA",
			role: "Главный организатор",
			bg: "#002FF7",
			image: photos.andrey,
		},
		{
			name: "MINI WOLFI",
			role: "CMM, Организатор команды мерча",
			bg: "#FFBF00",
			image: photos.wolfi,
		},
		{
			name: "МИША UVB",
			role: "Организатор гейм зоны",
			bg: "#020202",
			image: photos.misha,
		},
		{
			name: "САВВАТИЙ SAVVATOZ",
			role: "Организатор волонтеров",
			bg: "#FF3F25",
			image: photos.savvatiy,
		},
		{
			name: "СВЕТА SV_PAK",
			role: "Организатор маркета",
			bg: "#00C3FF",
			image: photos.sveta,
		},
		{
			name: "КСЕНИЯ МАЗУР",
			role: "Организатор сцены",
			bg: "#D81FFF",
			image: photos.ksenia,
		},
	];
</script>

<section>
	{#each organizers as org, i (i)}
		<div class="card">
			<div class="info">
				<div class="h4">{org.role}</div>
				<h2 class="name h2">{org.name}</h2>
			</div>

			<div class="image" style:--color={org.bg}>
				<div class="image__bg"></div>

				<img src={org.image} alt={org.name} loading="lazy" />
			</div>
		</div>
	{/each}
</section>

<style>
	section {
		max-width: 1920px;
		margin-inline: auto;
	}

	.card {
		display: grid;
		grid-template-columns: 1fr 1fr;
		grid-template-areas: "txt img";
		min-height: min(60vh, 700px);
	}

	.info {
		grid-area: txt;
		justify-self: end;
		width: min(100%, 37.5rem);
		padding: 20% 2em;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: clamp(0.7rem, 1.8vw, 1.6rem);
	}

	.name {
		font-size: clamp(2rem, 4vw, 4.8rem);
	}

	.image {
		grid-area: img;
		position: relative;
		clip-path: polygon(0 -20%, 100% -20%, 100% 95%, 0 100%);
	}
	.card:nth-child(2n) .image {
		clip-path: polygon(0 -20%, 100% -20%, 100% 100%, 0 95%);
	}
	.card:last-child .image {
		clip-path: none;
	}
	.image__bg {
		position: absolute;
		bottom: 0;
		background-color: var(--color);
		width: 100%;
		height: 100%;
		z-index: -1;
		clip-path: polygon(0 0%, 100% 5%, 100% 100%, 0 100%);
	}
	.card:nth-child(2n) .image__bg {
		clip-path: polygon(0 5%, 100% 0%, 100% 100%, 0 100%);
	}
	.card:first-child .image__bg {
		clip-path: none;
	}
	.image img {
		position: absolute;
		bottom: 0;
		height: 120%;
		width: 100%;
		object-fit: cover;
		object-position: top;
	}

	@media (min-width: 900px) {
		.card:nth-child(2n) {
			grid-template-areas: "img txt";
		}
		.card:nth-child(2n) .info {
			justify-self: start;
		}
	}

	@media (max-width: 899px) {
		.card {
			display: grid;
			grid-template-columns: 1fr;
			grid-template-rows: auto auto;
			grid-template-areas: "img" "txt";
			min-height: fit-content;
		}
		.card:last-child {
			margin-bottom: 4rem;
		}
		.info {
			justify-self: center;
			padding: clamp(2rem, 12vw, 4rem);
			gap: 1em;
		}
		.image {
			clip-path: polygon(0 -20%, 100% -20%, 100% 100%, 0 95%);
		}
		.card:first-child .image {
			clip-path: none;
		}
		.card:nth-child(2n) .image {
			clip-path: polygon(0 -20%, 100% -20%, 100% 95%, 0 100%);
		}
		.image__bg {
			height: 90%;
		}
		.image img {
			position: static;
			height: auto;
			max-width: 600px;
			margin-inline: auto;
		}
	}
</style>

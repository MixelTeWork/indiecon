<script lang="ts">
	import FestivalSprite from "$lib/components/FestivalSprite.svelte";

	const {
		title,
		striped = false,
		uppercase = striped,
		sprite,
	}: { title: string; striped?: boolean; uppercase?: boolean; sprite?: string } = $props();
</script>

<div class="page-title" class:striped class:uppercase>
	<h1 class="page-width h1">{title}</h1>
	{#if sprite}
		<div class="sprite sm-hide" aria-hidden="true"><FestivalSprite name={sprite} /></div>
	{/if}
</div>

<style>
	.page-title {
		position: relative;
		display: grid;
		place-items: center;
		min-height: clamp(13.5rem, 31vw, 37rem);
		max-width: 120rem;
		margin-inline: auto;
		padding-block: 1.5rem;
		text-align: center;
	}

	.uppercase {
		text-transform: uppercase;
	}

	.striped {
		background: linear-gradient(to right, #12399e 5%, #2953ba 5% 10.5%, #3b67dc 10.5% 89.5%, #2953ba 89.5% 95%, #12399e 95%);
		color: var(--color-white);
	}

	h1 {
		font-size: clamp(2.2rem, 10vw, 12rem);
		max-width: 13ch;
	}

	.sprite {
		position: absolute;
		right: 11.2%;
		bottom: max(-1.7rem, -1.42vw);
		--sprite-size: clamp(7rem, 16.15vw, 19.375rem);
		pointer-events: none;
	}

	@media (max-width: 700px) {
		h1 {
			font-size: clamp(2.25rem, 11.7vw, 4.5rem);
		}
	}
</style>

<script lang="ts">
	import { textWave } from "$lib/utils/textWave";
</script>

<div class="page-width section-space schedule">
	<p class="borderedCard" use:textWave>Расписание появится ближе к фестивалю.</p>
</div>

<style>
	.schedule {
		display: grid;
		justify-items: center;
	}

	p {
		max-width: 100%;
		padding: clamp(1.25rem, 3vw, 2.5rem);
		font-weight: 700;
		text-align: center;
	}
</style>

<script lang="ts">
	import animated from "$lib/assets/underparty/sections/contacts-animated.webp";
	import still from "$lib/assets/underparty/sections/contacts.webp";
	import FestivalBand from "./FestivalBand.svelte";
	import SocialButtons from "./SocialButtons.svelte";

	const { team = false }: { team?: boolean } = $props();
</script>

<section aria-labelledby="contact-title">
	<FestivalBand id="contact-title" title="Ссылки на соцсети" art={team ? undefined : { still, animated }} />
	<div class="page-width section-space festival-feature">
		<div>
			<h3 class="h2">Контакты</h3>
			<p>
				{team
					? "С командой организаторов можно познакомиться в соцсетях."
					: "Анонсы фестиваля, ответы на вопросы и новости о билетах публикуем в наших соцсетях."}
			</p>
		</div>
		<SocialButtons telegram={team ? "https://t.me/determevent" : undefined} />
	</div>
</section>

<style>
	h3 {
		text-transform: uppercase;
	}
</style>

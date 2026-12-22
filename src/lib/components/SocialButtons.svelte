<script lang="ts">
	import telegramIcon from "$lib/assets/tg.svg";
	import vkIcon from "$lib/assets/vk.svg";
	import { festival } from "$lib/content/festival";
	import Button from "./button/Button.svelte";

	const { telegram = festival.telegram }: { telegram?: string } = $props();
	const links = $derived([
		{ href: telegram, label: "Telegram", icon: telegramIcon },
		{ href: festival.vk, label: "ВКонтакте", icon: vkIcon },
	]);
</script>

<div class="socials">
	{#each links as { href, label, icon } (href)}
		<Button {href} target="_blank" rel="noopener noreferrer" aria-label={label}>
			<span class="icon" style:--icon={`url("${icon}")`} aria-hidden="true"></span>
		</Button>
	{/each}
</div>

<style>
	.socials {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--social-gap, clamp(0.75rem, 3vw, 2rem));
	}

	.icon {
		display: block;
		width: 1.65em;
		height: 1.25em;
		background: currentColor;
		mask: var(--icon) center / contain no-repeat;
	}
</style>

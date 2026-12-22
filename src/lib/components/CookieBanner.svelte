<script lang="ts">
	import { afterNavigate } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { onMount, tick } from "svelte";
	import { updateMetrica } from "$lib/utils/analytics";

	const key = "cookie-consent";
	let panel = $state<"prompt" | "settings" | null>(null);
	let allowed = $state(false);
	let analytics = $state(false);
	let toggle = $state<HTMLInputElement>();
	let settingsButton: HTMLButtonElement;
	let returnFocus = false;

	function restore() {
		let choice: string | null = null;
		try {
			choice = localStorage.getItem(key);
		} catch {
			// A browser can block local storage. Keep analytics off until an explicit choice.
		}
		allowed = choice === "accepted";
		panel = allowed || choice === "declined" ? null : "prompt";
		updateMetrica(allowed);
	}

	onMount(restore);
	afterNavigate(() => updateMetrica(allowed));

	async function settings(fromFooter: boolean) {
		returnFocus = fromFooter;
		analytics = allowed;
		panel = "settings";
		await tick();
		toggle?.focus({ preventScroll: true });
	}

	function cancel() {
		panel = returnFocus ? null : "prompt";
		if (returnFocus) settingsButton.focus({ preventScroll: true });
	}

	function save(value: boolean) {
		try {
			localStorage.setItem(key, value ? "accepted" : "declined");
		} catch {
			// The choice applies to this page only.
		}
		panel = null;
		allowed = value;
		updateMetrica(value);
		if (returnFocus) settingsButton.focus({ preventScroll: true });
	}
</script>

<svelte:window
	onstorage={(event) => {
		if (event.key === key || event.key === null) restore();
	}}
	onpageshow={(event) => {
		if (event.persisted) restore();
	}}
/>

<button type="button" class="settings" bind:this={settingsButton} onclick={() => settings(true)}>Настройки cookie</button>

{#if panel}
	<aside class="banner" aria-label="Настройки cookie">
		{#if panel === "settings"}
			<h2>Настройки cookie</h2>
			<p>
				<strong>Необходимые cookie</strong> действуют до конца сеанса. Браузер запоминает заказ, пока он доступен, и ваш выбор cookie, пока вы
				его не измените или не очистите данные сайта.
			</p>
			<label>
				<input type="checkbox" bind:this={toggle} bind:checked={analytics} />
				Яндекс Метрика и Вебвизор
			</label>
			<p>
				Помогают считать посещения и анализировать действия на сайте. Cookie Вебвизора действует 30 минут, идентификатор посетителя — до
				года.
				<a href={resolve("/privacy-policy")} target="_blank" rel="noopener noreferrer">Подробнее</a>
			</p>
			<div class="buttons">
				<button type="button" onclick={cancel}>Отмена</button>
				<button type="button" class="primary" onclick={() => save(analytics)}>Сохранить</button>
			</div>
		{:else}
			<p>
				С вашего согласия Яндекс Метрика и Вебвизор используют
				<a href={resolve("/privacy-policy")} target="_blank" rel="noopener noreferrer">cookie</a>
				для анализа посещений и записи действий на сайте.
				<button type="button" class="adjust" onclick={() => settings(false)}>Настроить</button>
			</p>
			<div class="buttons">
				<button type="button" onclick={() => save(false)}>Отклонить</button>
				<button type="button" class="primary" onclick={() => save(true)}>Принять</button>
			</div>
		{/if}
	</aside>
{/if}

<style>
	.settings {
		width: fit-content;
		color: var(--theme-main-text-muted);
	}
	.settings:hover,
	.adjust,
	a {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.banner {
		position: fixed;
		z-index: 20;
		inset-inline-end: 1rem;
		bottom: calc(1rem + env(safe-area-inset-bottom, 0px));
		width: min(29rem, 100% - 2rem);
		max-height: 85vh;
		overflow: auto;
		display: grid;
		gap: 0.8rem;
		padding: 1rem;
		border: 1px solid var(--theme-border);
		border-radius: 0.6rem;
		background: var(--theme-main-bg);
		color: var(--theme-main-text);
		box-shadow: 0 4px 20px #0002;
		font-size: 0.875rem;
		line-height: 1.5;
	}
	h2,
	label,
	strong {
		font-weight: 700;
	}
	h2 {
		font-size: 1.1rem;
	}
	.buttons,
	label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	input {
		width: 1rem;
		height: 1rem;
		accent-color: var(--theme-main-link);
	}
	.buttons {
		justify-content: flex-end;
		flex-wrap: wrap;
	}
	.buttons button {
		padding: 0.45rem 0.75rem;
		background: var(--theme-surface);
		border-radius: 0.3rem;
		font-weight: 600;
	}
	.buttons .primary {
		background: var(--theme-main-text);
		color: var(--theme-main-bg);
	}
</style>

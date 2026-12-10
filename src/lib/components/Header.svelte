<script lang="ts">
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import logoDark from "$lib/assets/underparty/hero/logo-dark.webp";
	import logoLight from "$lib/assets/underparty/hero/logo-light.webp";
	import { theme } from "$lib/utils/ThemeManager.svelte";

	let open = $state(false);
	let menuButton: HTMLButtonElement | undefined = $state();

	const navItems = [
		{ name: "Информация", route: "/info" },
		{ name: "Билеты", route: "/tickets" },
		{ name: "Прошедшее", route: "/past_festivals" },
		{ name: "О нас", route: "/about" },
		{ name: "Голосование", route: "/quest" },
		{ name: "Наборы", route: "/applications" },
	] as const;

	function onKeydown(event: KeyboardEvent) {
		if (!open || event.key !== "Escape") return;
		open = false;
		menuButton?.focus();
	}
</script>

<svelte:window onkeydown={onKeydown} />

<header>
	<div class="page-width header-layout" class:open>
		<a
			class="home"
			href={resolve("/")}
			aria-label="Главная"
			aria-current={page.route.id === "/(index)" ? "page" : undefined}
			onclick={() => (open = false)}
		>
			<img class="dark-hide" src={logoLight} width="108" height="53" alt="" />
			<img class="light-hide" src={logoDark} width="108" height="53" alt="" />
		</a>

		<nav id="site-navigation" aria-label="Разделы сайта">
			{#each navItems as { name, route } (route)}
				<a href={resolve(route)} aria-current={page.route.id === route ? "page" : undefined} onclick={() => (open = false)}>
					{name}
				</a>
			{/each}
		</nav>

		<div class="controls">
			<button
				class="theme-toggle"
				type="button"
				onclick={theme.toggle}
				aria-label="Переключение темы"
				aria-pressed={theme.current === "dark"}
			>
				{@render sun()}
				{@render moon()}
				<span class="theme-label">Тема</span>
			</button>
			<button
				class="menu-toggle"
				type="button"
				bind:this={menuButton}
				onclick={() => (open = !open)}
				aria-controls="site-navigation"
				aria-expanded={open}
				aria-label={open ? "Закрыть меню" : "Открыть меню"}
			>
				<span></span><span></span><span></span>
			</button>
		</div>
	</div>
</header>

{#snippet sun()}
	<svg
		aria-hidden="true"
		class="sun"
		xmlns="http://www.w3.org/2000/svg"
		height="1em"
		viewBox="0 -960 960 960"
		width="1em"
		fill="currentColor"
		><path
			d="M565-395q35-35 35-85t-35-85q-35-35-85-35t-85 35q-35 35-35 85t35 85q35 35 85 35t85-35Zm-226.5 56.5Q280-397 280-480t58.5-141.5Q397-680 480-680t141.5 58.5Q680-563 680-480t-58.5 141.5Q563-280 480-280t-141.5-58.5ZM80-440q-17 0-28.5-11.5T40-480q0-17 11.5-28.5T80-520h80q17 0 28.5 11.5T200-480q0 17-11.5 28.5T160-440H80Zm720 0q-17 0-28.5-11.5T760-480q0-17 11.5-28.5T800-520h80q17 0 28.5 11.5T920-480q0 17-11.5 28.5T880-440h-80ZM451.5-771.5Q440-783 440-800v-80q0-17 11.5-28.5T480-920q17 0 28.5 11.5T520-880v80q0 17-11.5 28.5T480-760q-17 0-28.5-11.5Zm0 720Q440-63 440-80v-80q0-17 11.5-28.5T480-200q17 0 28.5 11.5T520-160v80q0 17-11.5 28.5T480-40q-17 0-28.5-11.5ZM226-678l-43-42q-12-11-11.5-28t11.5-29q12-12 29-12t28 12l42 43q11 12 11 28t-11 28q-11 12-27.5 11.5T226-678Zm494 495-42-43q-11-12-11-28.5t11-27.5q11-12 27.5-11.5T734-282l43 42q12 11 11.5 28T777-183q-12 12-29 12t-28-12Zm-42-495q-12-11-11.5-27.5T678-734l42-43q11-12 28-11.5t29 11.5q12 12 12 29t-12 28l-43 42q-12 11-28 11t-28-11ZM183-183q-12-12-12-29t12-28l43-42q12-11 28.5-11t27.5 11q12 11 11.5 27.5T282-226l-42 43q-11 12-28 11.5T183-183Zm297-297Z"
		/></svg
	>
{/snippet}
{#snippet moon()}
	<svg
		aria-hidden="true"
		class="moon"
		xmlns="http://www.w3.org/2000/svg"
		height="1em"
		viewBox="0 -960 960 960"
		width="1em"
		fill="currentColor"
		><path
			d="M480-120q-151 0-255.5-104.5T120-480q0-138 90-239.5T440-838q13-2 23 3.5t16 14.5q6 9 6.5 21t-7.5 23q-17 26-25.5 55t-8.5 61q0 90 63 153t153 63q31 0 61.5-9t54.5-25q11-7 22.5-6.5T819-479q10 5 15.5 15t3.5 24q-14 138-117.5 229T480-120Zm0-80q88 0 158-48.5T740-375q-20 5-40 8t-40 3q-123 0-209.5-86.5T364-660q0-20 3-40t8-40q-78 32-126.5 102T200-480q0 116 82 198t198 82Zm-10-270Z"
		/></svg
	>
{/snippet}

<style>
	header {
		position: sticky;
		top: 0;
		z-index: 10;
		background: var(--theme-main-bg);
		padding-top: var(--safe-area-top);
		transition: var(--theme-transition);
	}

	.header-layout,
	nav,
	.controls {
		display: flex;
		align-items: center;
	}

	.header-layout {
		width: min(100% - 2 * var(--page-gutter), 110rem);
		justify-content: space-between;
		min-height: calc(var(--header-height) - var(--safe-area-top));
		gap: clamp(0.75rem, 3vw, 2.5rem);
		font-size: 0.9rem;
		font-weight: 700;
	}

	nav {
		justify-content: center;
		gap: clamp(0.75rem, 2.4vw, 2.25rem);
	}

	a,
	.theme-toggle {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	a:hover {
		text-decoration: underline;
		text-underline-offset: 0.35em;
	}

	.home {
		flex: none;
		width: clamp(4rem, 6.1vw, 6.75rem);
	}

	.home img {
		width: 100%;
	}

	.controls {
		gap: 0.75rem;
	}

	.theme-toggle {
		gap: 0.45rem;
		justify-content: center;
		min-width: 44px;
	}

	.sun,
	.moon {
		font-size: 1.55rem;
		line-height: 1;
	}

	.sun,
	:global(.dark) .moon {
		display: none;
	}

	:global(.dark) .sun {
		display: inline;
	}

	.menu-toggle {
		display: none;
	}

	@media (max-width: 900px) {
		nav {
			display: none;
			position: absolute;
			top: 100%;
			inset-inline: 0;
			align-items: stretch;
			gap: 0;
			max-height: calc(100dvh - var(--header-height));
			overflow-y: auto;
			padding: 0.5rem var(--page-gutter) 1rem;
			background: var(--theme-main-bg);
			border-bottom: 1px solid var(--theme-border);
		}

		.open nav {
			display: grid;
		}

		.theme-label {
			display: none;
		}

		.menu-toggle {
			display: grid;
			place-content: center;
			gap: 7px;
			width: 44px;
			height: 44px;
		}

		.menu-toggle span {
			width: 32px;
			height: 2px;
			background: var(--theme-main-text-muted);
		}
	}
</style>

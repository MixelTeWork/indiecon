<script lang="ts">
	import { resolve } from "$app/paths";
	import CookieBanner from "./CookieBanner.svelte";
	import logoDark from "$lib/assets/underparty/hero/logo-dark.webp";
	import logoLight from "$lib/assets/underparty/hero/logo-light.webp";
	import { festival, socialLinks } from "$lib/content/festival";

	const [mailbox, domain] = festival.contact.split("@");
</script>

<footer>
	<div class="page-width footer-content">
		<div class="brand">
			<a href={resolve("/")} class="footer-logo">
				<img class="dark-hide" src={logoLight} width="190" height="102" alt={festival.name} loading="lazy" decoding="async" />
				<img class="light-hide" src={logoDark} width="190" height="102" alt={festival.name} loading="lazy" decoding="async" />
			</a>
			<p>{festival.dates} {festival.year} · {festival.city} · {festival.age}</p>
		</div>
		<div class="contact">
			<strong>Контакты</strong>
			<a href="mailto:{festival.contact}">{mailbox}<wbr />@{domain}</a>
			<div class="social">
				{#each socialLinks as { label, href } (href)}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a {href} target="_blank" rel="noopener noreferrer">{label}</a>
				{/each}
			</div>
		</div>
		<div class="seller">
			<p>ИП Липатов Андрей Дмитриевич<br />ИНН: 972900101036</p>
			<a href={resolve("/offer")} target="_blank" rel="noopener noreferrer">Публичная оферта</a>
			<a href={resolve("/event-rules")} target="_blank" rel="noopener noreferrer">Правила мероприятия</a>
			<a href={resolve("/privacy-policy")} target="_blank" rel="noopener noreferrer">Политика обработки персональных данных</a>
			<CookieBanner />
		</div>
	</div>
</footer>

<style>
	footer {
		padding-block: clamp(2.25rem, 5vw, 4.5rem);
		border-top: 1px solid var(--theme-border);
	}

	.footer-content {
		--page-width: 108rem;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: clamp(1.35rem, 4vw, 3.75rem);
	}

	.brand,
	.contact,
	.seller {
		display: grid;
		align-content: start;
		gap: 0.75rem;
	}

	.social {
		display: flex;
		flex-wrap: wrap;
		gap: 0.85rem;
	}

	.seller {
		grid-column: 1 / -1;
		font-size: 0.875rem;
	}

	.brand {
		display: contents;
	}

	.brand p {
		grid-column: 1 / -1;
		grid-row: 2;
	}

	.contact {
		grid-area: 1 / 1;
	}

	.contact strong {
		font-weight: 750;
	}

	.footer-logo {
		display: block;
		grid-area: 1 / 2;
		align-self: start;
		justify-self: end;
		width: clamp(5rem, 8vw, 8rem);
	}

	a {
		width: fit-content;
		max-width: 100%;
		overflow-wrap: anywhere;
	}

	a:hover {
		text-decoration: underline;
		text-underline-offset: 0.3em;
	}

	@media (min-width: 901px) {
		.footer-content {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}

		.brand {
			display: grid;
			grid-area: 1 / 3;
			justify-items: end;
			text-align: right;
		}

		.brand p,
		.footer-logo {
			grid-area: auto;
		}

		.seller {
			grid-column: 2;
		}
	}
</style>

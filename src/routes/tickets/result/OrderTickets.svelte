<script lang="ts">
	import { onDestroy, onMount } from "svelte";
	import { loadTicketPng, type PurchasedTickets } from "$lib/api/sales";

	let { listing }: { listing: PurchasedTickets } = $props();
	let position = $state(0);
	let image = $state("");
	let error = $state("");
	let opened = $state(false);
	let loading = $state(false);
	let expired = $state(false);
	let controller: AbortController | undefined;
	const deadline = $derived(Date.parse(listing.expiresAt));
	const selected = $derived(listing.tickets.find((ticket) => ticket.position === position));
	const filename = $derived(listing.total === 1 ? "Билет.png" : `Билет ${position}.png`);

	function clearImage() {
		if (image) URL.revokeObjectURL(image);
		image = "";
	}

	function showError() {
		clearImage();
		error = "Не удалось открыть билет. Попробуйте ещё раз или проверьте письмо с билетами.";
	}

	function close() {
		controller?.abort();
		clearImage();
		opened = false;
		loading = false;
		error = "";
		position = 0;
	}

	function checkAccess() {
		if (Date.now() >= deadline) {
			close();
			expired = true;
		}
		return !expired;
	}

	onMount(() => {
		let timer: ReturnType<typeof setTimeout>;
		function schedule() {
			if (checkAccess()) timer = setTimeout(schedule, Math.min(deadline - Date.now(), 2_147_483_647));
		}
		schedule();
		return () => clearTimeout(timer);
	});
	onDestroy(close);

	async function show(next = 0) {
		if (!checkAccess()) return;
		controller?.abort();
		controller = new AbortController();
		const { signal } = controller;
		clearImage();
		opened = true;
		loading = true;
		error = "";
		try {
			position = next || listing.tickets[0].position;
			if (!selected) return;
			const png = await loadTicketPng(selected.file, signal);
			if (!signal.aborted && checkAccess()) image = URL.createObjectURL(png);
		} catch {
			if (signal.aborted) return;
			showError();
		} finally {
			if (!signal.aborted) loading = false;
		}
	}
</script>

<svelte:window onpagehide={close} />
<svelte:document onvisibilitychange={checkAccess} />

{#if expired}
	<p>Срок просмотра в браузере истёк. Проверьте письмо с билетами.</p>
{:else}
	<section class="tickets" aria-label="Билеты заказа">
		<div class="controls">
			<button class={opened ? "hide" : "checkout-action"} type="button" aria-expanded={opened} onclick={() => (opened ? close() : show())}>
				{opened ? "Скрыть билеты" : "Показать билеты"}
			</button>
			<p>
				Доступны до {new Date(deadline).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} по местному
				времени
			</p>
		</div>
		{#if opened}
			<p class="note">Здесь сохранены билеты на момент выпуска. Если вы меняли данные, используйте новые билеты из письма.</p>
			{#if selected}
				{#if listing.tickets.length > 1}
					<label
						>Выберите билет
						<select value={position} onchange={(e) => show(Number(e.currentTarget.value))}>
							{#each listing.tickets as ticket (ticket.position)}
								<option value={ticket.position}>{ticket.position}. {ticket.personName} · {ticket.typeName}</option>
							{/each}
						</select>
					</label>
				{:else}
					<strong>{selected.personName} · {selected.typeName}</strong>
				{/if}
			{/if}
			{#if loading}
				<p role="status">Загружаем билет…</p>
			{:else if error}
				<p class="error" role="alert">{error}</p>
				<button class="checkout-action" type="button" onclick={() => show(position)}>Попробовать снова</button>
			{:else if image && selected}
				<img
					src={image}
					onerror={(e) => {
						if (e.currentTarget.getAttribute("src") === image) showError();
					}}
					alt={`Билет ${position} с QR-кодом для ${selected.personName}`}
				/>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a class="checkout-action ym-disable-tracklink" download={filename} href={image}>Скачать билет (PNG)</a>
			{/if}
		{/if}
	</section>
{/if}

<style>
	.tickets {
		width: 100%;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: start;
		gap: 1.1rem;
		overflow-wrap: anywhere;
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
	}

	.controls p,
	.note {
		color: var(--theme-main-text-muted);
		font-size: 0.95em;
	}

	.hide {
		text-decoration: underline;
		padding-block: 0.5rem;
	}

	label {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
		/* WebKit counts the entire option text in the page width. */
		overflow: clip;
		overflow-clip-margin: 4px;
		gap: 0.45rem;
		width: 100%;
	}

	select {
		width: 100%;
		min-width: 0;
		border: 2px solid currentColor;
		border-radius: 0.4rem;
		padding: 0.8rem;
	}

	img {
		max-width: 100%;
		max-height: 65vh;
		width: auto;
		height: auto;
		justify-self: center;
	}

	.error {
		color: var(--theme-error);
	}
</style>

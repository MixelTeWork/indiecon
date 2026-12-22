<script lang="ts">
	import { resolve } from "$app/paths";
	import { festival } from "$lib/content/festival";

	const { paid = false }: { paid?: boolean } = $props();
</script>

{#if paid}
	<p class="refund">
		<strong>Для полного возврата отправьте заявку до {festival.refundDeadline} включительно.</strong>
		Напишите на <a href={`mailto:${festival.contact}`}>{festival.contact}</a>. Укажите номер заказа и имена на возвращаемых билетах.
		Приложите чек или другие сведения об оплате.
		<a href={resolve("/offer#refund")} target="_blank" rel="noopener noreferrer">Условия возврата</a>
	</p>
{:else}
	<p>
		Если у вас возникли вопросы или трудности с покупкой, напишите нам на
		<a href={`mailto:${festival.contact}`}>{festival.contact}</a>. Укажите номер заказа, если он уже оформлен.
	</p>
{/if}

<style>
	.refund strong {
		display: block;
		margin-bottom: 0.4rem;
	}
	a {
		overflow-wrap: anywhere;
		text-decoration: underline;
	}
</style>

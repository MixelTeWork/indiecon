<script lang="ts">
	import { resolve } from "$app/paths";
	import MarkdownDocument from "$lib/components/MarkdownDocument.svelte";
	import EventRules from "$lib/content/legal/event-rules.md";
</script>

<MarkdownDocument title="Правила мероприятия" document={EventRules}>
	<h1>Правила мероприятия</h1>
	<p>Разделы 2–5 <a href={resolve("/offer")}>публичной оферты</a> от 22.12.2026.</p>
</MarkdownDocument>

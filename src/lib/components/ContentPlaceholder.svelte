<script lang="ts">
	const { text }: { text: string } = $props();
</script>

<p>{text}</p>

<style>
	p {
		padding: clamp(1.25rem, 3vw, 2rem);
		border: 2px dashed var(--theme-border);
		background: var(--theme-surface);
		color: var(--theme-main-text-muted);
	}
</style>

<script lang="ts">
	import Examples from '../../../gallery/Examples.svelte';
</script>

<Examples
	stacked
	modules={import.meta.glob('./*.example.svelte', { eager: true })}
	sources={import.meta.glob('./*.example.svelte', {
		eager: true,
		query: '?raw',
		import: 'default'
	})}
/>

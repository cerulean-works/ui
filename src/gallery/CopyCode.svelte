<script lang="ts">
	/** An example's source, folded until opened, with a copy button. */
	let { code }: { code: string } = $props();

	const shown = $derived(code.replace(/<!--\s*gallery[\s\S]*?-->\s*/g, '').trim());
	let copied = $state(false);

	async function copy() {
		await navigator.clipboard.writeText(shown);
		copied = true;
		setTimeout(() => (copied = false), 1200);
	}
</script>

<details class="group rounded-lg border bg-card">
	<summary
		class="flex h-8 cursor-pointer items-center justify-between px-3 text-small text-muted-foreground select-none"
	>
		Code
		<button
			type="button"
			class="rounded-sm px-1.5 hover:text-foreground"
			onclick={(e) => {
				e.preventDefault();
				void copy();
			}}
		>
			{copied ? 'Copied' : 'Copy'}
		</button>
	</summary>
	<pre class="overflow-x-auto border-t px-3 py-2.5 font-mono text-small"><code>{shown}</code></pre>
</details>

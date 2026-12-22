<script lang="ts">
	import { Time } from '@cerulean-works/ui';

	const now = Date.now();
	const rows = [
		['sweep-18 queued', now - 20_000],
		['sweep-17 finished', now - 14 * 60_000],
		['distill-3 started', now - 5 * 3_600_000],
		['probe-9 archived', now - 3 * 86_400_000],
		['baseline-1 created', now - 70 * 86_400_000],
		['Next maintenance', now + 2 * 3_600_000]
	] as const;
</script>

<ul class="grid max-w-sm text-body">
	{#each rows as [what, at] (what)}
		<li class="flex h-8 items-center justify-between border-b border-divider">
			{what}
			<Time value={at} class="text-muted-foreground" />
		</li>
	{/each}
</ul>

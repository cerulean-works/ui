<script lang="ts">
	import { Bar } from '@cerulean-works/ui';

	const crawls = [
		{ name: 'news-tw', done: 812, of: 1000, state: 'running' },
		{ name: 'gov-open-data', done: 1000, of: 1000, state: 'finished' },
		{ name: 'forum-archive', done: 431, of: 1200, state: 'preempting' },
		{ name: 'patents', done: 96, of: 900, state: 'failed' }
	] as const;
</script>

<div class="grid w-72 gap-2.5">
	{#each crawls as crawl (crawl.name)}
		<div class="grid grid-cols-[7rem_1fr] items-center gap-3">
			<span class="truncate text-small text-subtle">{crawl.name}</span>
			<Bar value={crawl.done} max={crawl.of} state={crawl.state} label="{crawl.name} pages" />
		</div>
	{/each}
</div>

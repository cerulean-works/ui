<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface NoticeProps {
		/** `ok` done, `warn` held up, `bad` broken (said at once to screen readers), `plain` a note. */
		tone?: 'ok' | 'warn' | 'bad' | 'plain';
		children: Snippet;
		class?: string;
	}
</script>

<script lang="ts">
	import StateMark from '../state-mark/StateMark.svelte';
	import { cn } from '../utils/index.js';
	import { words } from '../words/index.js';

	let { tone = 'plain', children, class: className }: NoticeProps = $props();

	const MARK = {
		ok: { state: 'finished', label: words().ready },
		warn: { state: 'preempting', label: words().warning },
		bad: { state: 'failed', label: words().error },
		plain: { state: 'idle', label: words().note }
	} as const;
</script>

<!--
	@component
	A note in the page's flow, read whole (it wraps; a StateMark cuts at one line): what's
	missing, what happened, what to do next. A state dot leads it, in its tone's colour.

	```svelte
	<Notice tone="warn">CI access ends in 3 days. <a href="/ci">Renew it</a>.</Notice>
	```
-->
<div
	data-slot="notice"
	class={cn('flex items-start gap-1.5 text-body', className)}
	role={tone === 'bad' ? 'alert' : undefined}
>
	<StateMark state={MARK[tone].state} label={MARK[tone].label} dot class="my-1" />
	<div class="min-w-0 flex-1">{@render children()}</div>
</div>

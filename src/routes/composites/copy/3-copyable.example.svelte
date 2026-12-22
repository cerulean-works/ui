<script lang="ts">
	import { Chip, copyable } from '@cerulean-works/ui';
</script>

<div class="flex flex-wrap items-center gap-3 text-body">
	<code
		class="rounded-xs px-1 font-mono text-small text-muted-foreground hover:bg-muted data-copied:text-state-finished"
		{@attach copyable('a3f9c2e', 'Copy commit')}
	>
		a3f9c2e
	</code>
	<span {@attach copyable('nchc-login-2', 'Copy host')}>
		<Chip label="nchc-login-2" mono />
	</span>
</div>

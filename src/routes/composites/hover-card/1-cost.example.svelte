<script lang="ts">
	import { Breakdown, card, money } from '@cerulean-works/ui';

	const costs = [
		{ label: 'GPU hours', value: 312.4 },
		{ label: 'Storage', value: 61.9 },
		{ label: 'Egress', value: 22.75 },
		{ label: 'Checkpoints', value: 9.8 },
		{ label: 'Logs', value: 3.1 },
		{ label: 'Snapshots', value: 2.05 }
	];
	const total = costs.reduce((sum, c) => sum + c.value, 0);
</script>

{#snippet breakdown()}
	<Breakdown
		title="Cost this month"
		parts={costs}
		{total}
		format={money}
		footnote="Billed hourly, updated 5 minutes ago"
	/>
{/snippet}

<p class="text-body text-muted-foreground">
	Spent
	<span
		class="font-medium text-foreground tabular-nums underline decoration-border decoration-dotted underline-offset-4"
		{@attach card(breakdown, { summary: `${money(total)} this month, GPU hours most` })}
	>
		{money(total)}
	</span>
	of a $500 budget
</p>

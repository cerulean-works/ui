<script lang="ts">
	import { Breakdown, card, money } from '@cerulean-works/ui';

	const costs = [
		{ label: 'GPU hours', value: 312 },
		{ label: 'Storage', value: 62 },
		{ label: 'Egress', value: 23 },
		{ label: 'Checkpoints, logs and snapshots', value: 15, other: true }
	];
	// One precision on the card: whole dollars, so the rows add up to the total as read.
	const dollars = (n: number) => money(n, 'USD', { cents: false });
	const budget = 500;
	const total = costs.reduce((sum, c) => sum + c.value, 0);
</script>

{#snippet breakdown()}
	<Breakdown
		title="This month's budget"
		parts={costs}
		total={budget}
		rest="Budget left"
		format={dollars}
		footnote="Billed hourly"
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
	of a {money(budget)} budget
</p>

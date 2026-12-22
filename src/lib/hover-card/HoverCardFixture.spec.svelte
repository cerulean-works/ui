<script lang="ts">
	import '../../routes/layout.css';
	import HintLayer from '../hint/HintLayer.svelte';
	import { hint } from '../hint/hint.svelte.js';
	import { card, cards } from './card.svelte.js';
</script>

{#snippet detail()}<p data-testid="content">Cost detail <a href="#more">More</a></p>{/snippet}
{#snippet row(id: string)}<p data-testid="content">Row {id}</p>{/snippet}

<HintLayer />
<div style="padding: 40px; display: grid; gap: 24px; justify-items: start">
	<div style="display: flex; gap: 320px">
		<span data-testid="mark" {@attach card(detail, { summary: '$412, by part' })}>$412</span>
		<button data-testid="hinted" {@attach hint('Pause')}>Pause</button>
	</div>
	<table>
		<tbody {@attach cards(row, { summary: (id) => `Row ${id}` })}>
			<tr>
				<td data-testid="a" data-card="a">A</td>
				<td data-testid="b" data-card="b">B</td>
				<td data-testid="plain">plain</td>
			</tr>
		</tbody>
	</table>
</div>

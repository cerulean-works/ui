<script lang="ts">
	import { Legend, seriesColors } from '@cerulean-works/ui';

	// Credit burn by member, biggest first: only the top five wear a colour.
	const members = ['ak', 'wayne', 'harry', 'mei', 'jun', 'tsai', 'lin', 'chen'];
	const colors = seriesColors();
</script>

<Legend keys={members} {colors} top={members.slice(0, 5)} label="Credit burn by member" />

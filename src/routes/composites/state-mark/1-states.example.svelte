<script lang="ts">
	import { StateMark } from '@cerulean-works/ui';
</script>

<div class="flex flex-wrap gap-x-5 gap-y-2">
	<StateMark state="running" />
	<StateMark state="preempting" />
	<StateMark state="crashed" />
	<StateMark state="finished" />
	<StateMark state="PENDING" />
</div>

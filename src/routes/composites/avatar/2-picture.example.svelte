<script lang="ts">
	import { Avatar } from '@cerulean-works/ui';

	// Stands in for an uploaded picture.
	const picture =
		'data:image/svg+xml,' +
		encodeURIComponent(
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#5aa1e8"/><stop offset="1" stop-color="#1f4f8a"/></linearGradient></defs><rect width="8" height="8" fill="url(#g)"/></svg>'
		);
</script>

<div class="flex items-center gap-5 text-body">
	<span class="flex items-center gap-2">
		<Avatar name="Cerulean Bot" src={picture} size="md" decorative />Cerulean Bot
	</span>
	<span class="flex items-center gap-2">
		<!-- A picture that fails to load falls back to the initials. -->
		<Avatar name="Wayne Lee" src="data:image/png;base64,broken" size="md" decorative />Wayne Lee
	</span>
</div>

<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';
</script>

<!-- The dim behind a dialog, sheet or alert dialog; their Content draws it. -->
<DialogPrimitive.Overlay
	data-slot="dialog-overlay"
	class="fixed inset-0 z-50 bg-overlay data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in"
/>

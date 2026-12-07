<script lang="ts" module>
	export interface ConfirmDialogProps {
		/** Whether it is open; bind it, and set it `true` to ask. */
		open?: boolean;
		/** The question, naming what it acts on: `Delete run sweep-17?` */
		title: string;
		/** One sentence, only when it says what the title doesn't: `Its 12 checkpoints go too.` */
		description?: string;
		/** The confirming button's text, a verb: `Delete`, `Pause`. Default `Confirm`. */
		confirmLabel?: string;
		/** The backing-out button's text, named for what it keeps: `Keep running`. Default `Cancel`. */
		cancelLabel?: string;
		/** A removal or anything hard to undo: the confirming button turns destructive. */
		danger?: boolean;
		/**
		 * Asks for this text to be typed before confirming (a name to delete), for what can't be
		 * undone at all.
		 */
		confirmText?: string;
		/**
		 * Does the thing. A returned promise holds the dialog open with the button pending: it
		 * closes once the promise resolves, and stays open with the error's message if it rejects.
		 */
		onconfirm: () => unknown;
	}

	/** A failure's message, for the error line: an Error's, a string as is, else a generic one. */
	function failureMessage(failure: unknown): string {
		if (failure instanceof Error && failure.message) return failure.message;
		if (typeof failure === 'string' && failure) return failure;
		return 'Something went wrong. Try again.';
	}
</script>

<script lang="ts">
	import { tick, untrack } from 'svelte';
	import * as AlertDialog from '../alert-dialog/index.js';
	import FormError from '../form-error/FormError.svelte';
	import Input from '../input/Input.svelte';
	import CopyButton from '../copy/CopyButton.svelte';

	let {
		open = $bindable(false),
		title,
		description,
		confirmLabel = 'Confirm',
		cancelLabel = 'Cancel',
		danger = false,
		confirmText,
		onconfirm
	}: ConfirmDialogProps = $props();

	const uid = $props.id();
	let pending = $state(false);
	let error = $state<string | null>(null);
	let typed = $state('');
	let field = $state<HTMLInputElement | null>(null);
	let cancel = $state<HTMLElement | null>(null);
	let action = $state<HTMLElement | null>(null);

	// Opened again, from here or by the parent, it starts clean.
	$effect(() => {
		if (!open) return;
		untrack(() => {
			error = null;
			typed = '';
		});
	});

	const typedRight = $derived(confirmText === undefined || typed.trim() === confirmText);

	/** Closing while the action runs would hide its outcome: it stays open until it settles. */
	function setOpen(next: boolean) {
		if (pending) return;
		open = next;
	}

	async function confirm(e: SubmitEvent) {
		e.preventDefault();
		if (pending || !typedRight) return;
		pending = true;
		error = null;
		try {
			await onconfirm();
			pending = false;
			setOpen(false);
		} catch (failure) {
			pending = false;
			error = failureMessage(failure);
			// The action was disabled while it ran, which dropped focus; give it back for a retry.
			await tick();
			(field ?? action)?.focus();
		}
	}
</script>

<!--
	@component
	Asks before a destructive or risky change, then does it: the button shows `pending` while
	`onconfirm` runs, the dialog closes when it resolves, and stays open with the error when it
	rejects. Focus starts on Cancel, or on the field when a name must be typed.

	```svelte
	<Button variant="destructive" icon="trash" onclick={() => (open = true)}>Delete</Button>
	<ConfirmDialog
		bind:open
		title="Delete run sweep-17?"
		description="Its 12 checkpoints go too."
		confirmLabel="Delete"
		danger
		onconfirm={() => api.deleteRun(run.id)}
	/>
	```
-->
<AlertDialog.Root bind:open={() => open, setOpen}>
	<AlertDialog.Content
		onOpenAutoFocus={(e) => {
			e.preventDefault();
			(field ?? cancel)?.focus();
		}}
	>
		<AlertDialog.Header>
			<AlertDialog.Title>{title}</AlertDialog.Title>
			{#if description}
				<AlertDialog.Description>{description}</AlertDialog.Description>
			{/if}
		</AlertDialog.Header>
		<form class="grid gap-4" onsubmit={confirm}>
			{#if confirmText !== undefined}
				<div class="grid gap-1.5">
					<!-- Not a Label: its select-none would keep the name from being selected. -->
					<div class="flex min-w-0 items-center gap-1">
						<p id="{uid}-prompt" class="min-w-0 text-small text-muted-foreground">
							Type <span class="font-mono break-all text-foreground">{confirmText}</span> to confirm
						</p>
						<CopyButton
							text={confirmText}
							label="Copy name"
							size="icon-xs"
							oncopied={() => field?.focus()}
						/>
					</div>
					<Input
						bind:ref={field}
						bind:value={typed}
						aria-labelledby="{uid}-prompt"
						autocomplete="off"
						spellcheck="false"
						disabled={pending}
					/>
				</div>
			{/if}
			<FormError {error} />
			<AlertDialog.Footer>
				<AlertDialog.Cancel bind:ref={cancel} disabled={pending}>{cancelLabel}</AlertDialog.Cancel>
				<AlertDialog.Action
					bind:ref={action}
					type="submit"
					variant={danger ? 'destructive' : 'primary'}
					{pending}
					disabled={!typedRight}
				>
					{confirmLabel}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</form>
	</AlertDialog.Content>
</AlertDialog.Root>

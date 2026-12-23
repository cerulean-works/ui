<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface ConfirmDialogProps<T = unknown> {
		/** Whether it is open; bind it, and set it `true` to ask. */
		open?: boolean;
		/** The question, naming what it acts on: `Delete run sweep-17?` */
		title: string;
		/** One sentence, only when it says what the title doesn't: `Its 12 checkpoints go too.` */
		description?: string;
		/** What goes with it, a plain row each: `3 datasets (12 GB)`, `2 models`. */
		consequences?: string[];
		/**
		 * The change's own fields (a role, a date), above the reason: a `Label` and its input each.
		 * The first takes focus as the dialog opens.
		 */
		children?: Snippet;
		/** `lg` (512px) for fields or a `Properties` list; default `sm` (384px). */
		size?: 'sm' | 'lg';
		/** The fields are complete: the confirming button waits until they are (default true). */
		ready?: boolean;
		/**
		 * Asks why, for an audit log, starting from this text (which follows it until edited);
		 * `onconfirm` gets what was given. Omitted, no reason is asked.
		 */
		reason?: string;
		/** Said beside the reason's label (default `Recorded in the audit log`). */
		reasonHint?: string;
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
		 * Does the thing, with the reason given ('' when none is asked). A returned promise holds
		 * the dialog open with the button pending: it closes once the promise resolves, and stays
		 * open with the error's message if it rejects.
		 */
		onconfirm: (reason: string) => T | Promise<T>;
		/** After it closed on success, with what `onconfirm` gave (the row the server posted). */
		ondone?: (result: T) => void;
	}

	/** A failure's message, for the error line: an Error's, a string as is, else a generic one. */
	function failureMessage(failure: unknown): string {
		if (failure instanceof Error && failure.message) return failure.message;
		if (typeof failure === 'string' && failure) return failure;
		return words().somethingWrong;
	}
</script>

<script lang="ts" generics="T = unknown">
	import { tick, untrack } from 'svelte';
	import { hint } from '../hint/index.js';
	import Label from '../label/Label.svelte';
	import * as AlertDialog from '../alert-dialog/index.js';
	import FormError from '../form-error/FormError.svelte';
	import Input from '../input/Input.svelte';
	import CopyButton from '../copy/CopyButton.svelte';
	import { words } from '../words/index.js';

	let {
		open = $bindable(false),
		title,
		description,
		confirmLabel = words().confirm,
		cancelLabel = words().cancel,
		danger = false,
		confirmText,
		consequences,
		children,
		size = 'sm',
		ready = true,
		reason,
		reasonHint = words().auditLog,
		onconfirm,
		ondone
	}: ConfirmDialogProps<T> = $props();

	const uid = $props.id();
	let pending = $state(false);
	let error = $state<string | null>(null);
	let typed = $state('');
	let why = $state('');
	let edited = $state(false);
	let field = $state<HTMLInputElement | null>(null);
	let cancel = $state<HTMLElement | null>(null);
	let own = $state<HTMLElement | null>(null);
	/** The first of the change's own fields that takes typing: focus goes there, not to Cancel. */
	const FIELD = [
		'input:not([type="hidden"]):not(:disabled):not([readonly])',
		'textarea:not(:disabled):not([readonly])',
		'select:not(:disabled)',
		'[data-slot="select-trigger"]:not(:disabled)',
		'[role="combobox"]:not([aria-disabled="true"])'
	].join(', ');
	const firstField = () => own?.querySelector<HTMLElement>(FIELD) ?? null;
	let action = $state<HTMLElement | null>(null);

	// Opened again, from here or by the parent, it starts clean.
	$effect(() => {
		if (!open) return;
		untrack(() => {
			error = null;
			typed = '';
			edited = false;
		});
	});
	// The reason follows its suggestion (which may follow the fields) until it is edited.
	$effect(() => {
		if (open && !edited) why = reason ?? '';
	});

	const typedRight = $derived(confirmText === undefined || typed.trim() === confirmText);

	/** Closing while the action runs would hide its outcome: it stays open until it settles. */
	function setOpen(next: boolean) {
		if (pending) return;
		open = next;
	}

	async function confirm(e: SubmitEvent) {
		e.preventDefault();
		if (pending || !typedRight || !ready) return;
		if (reason !== undefined && !why.trim()) {
			error = words().reasonMissing;
			return;
		}
		pending = true;
		error = null;
		try {
			const result = await onconfirm(why.trim());
			pending = false;
			setOpen(false);
			ondone?.(result);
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
	rejects. Focus starts on the first field of its own, else the field where a name must be
	typed, else Cancel. A change with
	fields of its own (a role, an expiry) puts them in as children, with `ready`; one an audit
	log records asks a `reason`.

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
		class={size === 'lg' ? 'max-w-lg' : undefined}
		onOpenAutoFocus={(e) => {
			e.preventDefault();
			(firstField() ?? field ?? cancel)?.focus();
		}}
	>
		<AlertDialog.Header>
			<AlertDialog.Title>{title}</AlertDialog.Title>
			{#if description}
				<AlertDialog.Description>{description}</AlertDialog.Description>
			{/if}
		</AlertDialog.Header>
		{#if consequences?.length}
			<ul class="grid gap-1 rounded-md border px-3 py-2 text-body text-muted-foreground">
				{#each consequences as line, i (i)}
					<li>{line}</li>
				{/each}
			</ul>
		{/if}
		<form class="grid gap-4" onsubmit={confirm}>
			{#if children}<div bind:this={own} class="contents">{@render children()}</div>{/if}
			{#if reason !== undefined}
				<div class="grid gap-1.5">
					<Label for="{uid}-reason"><span {@attach hint(reasonHint)}>{words().reason}</span></Label>
					<Input
						id="{uid}-reason"
						bind:value={why}
						oninput={() => (edited = true)}
						maxlength={1000}
						autocomplete="off"
						disabled={pending}
					/>
				</div>
			{/if}
			{#if confirmText !== undefined}
				<div class="grid gap-1.5">
					<!-- Not a Label: its select-none would keep the name from being selected. -->
					<div class="flex min-w-0 items-center gap-1">
						<p id="{uid}-prompt" class="min-w-0 text-small text-muted-foreground">
							{words().typeToConfirm[0]}
							<span class="font-mono break-all text-foreground">{confirmText}</span>
							{words().typeToConfirm[1]}
						</p>
						<CopyButton
							text={confirmText}
							label={words().copyName}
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
					disabled={!typedRight || !ready}
				>
					{confirmLabel}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</form>
	</AlertDialog.Content>
</AlertDialog.Root>

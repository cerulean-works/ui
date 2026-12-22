/** How long the tick stays after a save lands. */
export const SAVED_MS = 2000;

/**
 * A setting that saves by itself: on Enter or when its field loses focus, or as soon as a switch
 * or a select changes. `saved()` after it lands shows the tick for a moment.
 */
export class AutoSave {
	/** The tick is showing. */
	shown = $state(false);
	#timer: ReturnType<typeof setTimeout> | undefined;

	/** Sends `form`, from a field's blur or a control's change, when `changed` says so. */
	save(form: HTMLFormElement | null | undefined, changed = true) {
		if (form && changed) form.requestSubmit();
	}

	/** After a change lands: the tick, for two seconds. */
	saved = () => {
		this.shown = true;
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => (this.shown = false), SAVED_MS);
	};
}

/** An error message as a sentence: its first letter capitalised, as servers rarely send it. */
export function sentence(error: string): string {
	const text = error.trim();
	return text.charAt(0).toUpperCase() + text.slice(1);
}

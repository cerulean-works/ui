/** The five state colours, the `--state-*` tokens. */
export type StateTone = 'running' | 'finished' | 'preempting' | 'failed' | 'idle';

/**
 * The words the apps use for run, job, node and crawl states, by the colour each one takes.
 * Moving is blue, done is green, held up is amber, broken is red, and waiting or gone is faint.
 */
const TONES: Record<string, StateTone> = {
	running: 'running',
	active: 'running',
	started: 'running',
	provisioning: 'running',
	completing: 'running',
	allocated: 'running',
	mixed: 'running',
	finished: 'finished',
	completed: 'finished',
	succeeded: 'finished',
	done: 'finished',
	ok: 'finished',
	healthy: 'finished',
	preempting: 'preempting',
	preempted: 'preempting',
	paused: 'preempting',
	suspended: 'preempting',
	waits: 'preempting',
	draining: 'preempting',
	drained: 'preempting',
	degraded: 'preempting',
	warning: 'preempting',
	failed: 'failed',
	crashed: 'failed',
	error: 'failed',
	timeout: 'failed',
	out_of_memory: 'failed',
	node_fail: 'failed',
	down: 'failed',
	unreachable: 'failed',
	idle: 'idle',
	pending: 'idle',
	queued: 'idle',
	cancelled: 'idle',
	canceled: 'idle',
	stopped: 'idle',
	unknown: 'idle'
};

/**
 * The colour a state word takes, case and spacing aside (`'CANCELLED by 1042'` reads as
 * cancelled, Slurm's way). A word the table doesn't know is `idle`: faint, never alarming.
 */
export function stateTone(state: string): StateTone {
	const word = state.trim().toLowerCase().split(/\s+/)[0]?.replace(/-/g, '_') ?? '';
	return TONES[word] ?? 'idle';
}

import { clearLocalCache } from '../engine/ai/cache';
import { buildLookback, type LookbackResult, type PipelineOptions } from '../engine/pipeline';
import { ChatError, type ParsedChat, type ProgressEvent, type ProgressFn } from '../engine/types';

export type SessionError = { code: ChatError['code'] | 'unknown'; message: string };

export type SessionState =
  | { status: 'idle' }
  | { status: 'processing'; fileName: string; steps: ProgressEvent[] }
  | { status: 'ready'; result: LookbackResult; year: number | null; updating: boolean }
  | { status: 'error'; error: SessionError };

export interface SessionDeps {
  parse: (file: File, onProgress: ProgressFn, signal: AbortSignal) => Promise<ParsedChat>;
  build?: typeof buildLookback;
  pipeline?: Pick<PipelineOptions, 'llm'>;
  clearCache?: () => void;
}

export interface LookbackSession {
  getState(): SessionState;
  subscribe(listener: () => void): () => void;
  load(file: File): Promise<void>;
  setYear(year: number | null): Promise<void>;
  cancel(): void;
  reset(options?: { clearCache?: boolean }): void;
}

const ABORTED = Symbol('aborted');

export function toSessionError(e: unknown): SessionError {
  if (e instanceof ChatError) return { code: e.code, message: e.message };
  return { code: 'unknown', message: 'Something went wrong while building your wrap. Export the chat again and try once more.' };
}

export function createSession(deps: SessionDeps): LookbackSession {
  const build = deps.build ?? buildLookback;
  const listeners = new Set<() => void>();
  let state: SessionState = { status: 'idle' };
  let chat: ParsedChat | null = null;
  let controller: AbortController | null = null;

  const set = (next: SessionState) => {
    state = next;
    for (const l of listeners) l();
  };
  const begin = () => {
    controller?.abort(ABORTED);
    controller = new AbortController();
    return controller.signal;
  };
  const run = async (signal: AbortSignal, year: number | null | undefined, onProgress: ProgressFn) => {
    const result = await build(chat!, { ...deps.pipeline, year, signal, onProgress });
    if (!signal.aborted) set({ status: 'ready', result, year: result.stats.scope.year, updating: false });
  };
  const fail = (signal: AbortSignal, e: unknown) => {
    if (!signal.aborted) set({ status: 'error', error: toSessionError(e) });
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async load(file) {
      const signal = begin();
      chat = null;
      const steps: ProgressEvent[] = [];
      const onProgress: ProgressFn = (step) => {
        if (signal.aborted) return;
        steps.push(step);
        set({ status: 'processing', fileName: file.name, steps: [...steps] });
      };
      set({ status: 'processing', fileName: file.name, steps: [] });
      try {
        chat = await deps.parse(file, onProgress, signal);
        if (!signal.aborted) await run(signal, undefined, onProgress);
      } catch (e) {
        fail(signal, e);
      }
    },
    async setYear(year) {
      if (!chat || state.status !== 'ready') return;
      const signal = begin();
      set({ ...state, updating: true });
      try {
        await run(signal, year, () => {});
      } catch (e) {
        fail(signal, e);
      }
    },
    cancel() {
      controller?.abort(ABORTED);
      controller = null;
      if (state.status === 'processing') set({ status: 'idle' });
      else if (state.status === 'ready' && state.updating) set({ ...state, updating: false });
    },
    reset(options = {}) {
      controller?.abort(ABORTED);
      controller = null;
      chat = null;
      if (options.clearCache) (deps.clearCache ?? clearLocalCache)();
      set({ status: 'idle' });
    },
  };
}

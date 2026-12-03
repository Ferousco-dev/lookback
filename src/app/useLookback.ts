import { useMemo, useSyncExternalStore } from 'react';
import { llmFromConfig, parseInWorker } from '../engine/client';
import { createSession, type LookbackSession, type SessionState } from './session';

let shared: LookbackSession | undefined;

export function getSession(): LookbackSession {
  shared ??= createSession({ parse: parseInWorker, pipeline: { llm: llmFromConfig() } });
  return shared;
}

export function useLookback(session: LookbackSession = getSession()): SessionState & { session: LookbackSession } {
  const state = useSyncExternalStore(session.subscribe, session.getState, session.getState);
  return useMemo(() => ({ ...state, session }), [state, session]);
}

import { appConfig, type AppConfig } from '../config/env';
import { localStorageStore, withCache } from './ai/cache';
import { createGeminiClient, type LlmClient } from './ai/gemini';
import { ChatError, type ParsedChat, type ProgressFn } from './types';
import type { WorkerRequest, WorkerResponse } from './worker';

export function parseInWorker(file: File, onProgress?: ProgressFn, signal?: AbortSignal): Promise<ParsedChat> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    const stop = () => worker.terminate();
    signal?.addEventListener('abort', () => {
      stop();
      reject(signal.reason);
    });
    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const msg = e.data;
      if (msg.type === 'progress') return onProgress?.(msg.event);
      stop();
      if (msg.type === 'done') resolve(msg.chat);
      else reject(new ChatError(msg.code as ChatError['code'], msg.message));
    };
    worker.onerror = (e) => {
      stop();
      reject(new Error(e.message || 'The chat reader crashed.'));
    };
    worker.postMessage({ file } satisfies WorkerRequest);
  });
}

export function llmFromConfig(config: AppConfig = appConfig()): LlmClient | null {
  if (!config.gemini) return null;
  const { apiKey, model } = config.gemini;
  return withCache(createGeminiClient({ apiKey, model }), localStorageStore(), `lookback:${model}`);
}

import { DEFAULT_GEMINI_MODEL } from './lookback';

export interface AppConfig {
  gemini: { apiKey: string; model: string } | null;
  warnings: string[];
}

export type EnvSource = Record<string, string | boolean | undefined>;

const clean = (v: EnvSource[string]) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

export function readConfig(env: EnvSource): AppConfig {
  const apiKey = clean(env.VITE_GEMINI_API_KEY);
  return {
    gemini: apiKey ? { apiKey, model: clean(env.VITE_GEMINI_MODEL) ?? DEFAULT_GEMINI_MODEL } : null,
    warnings: apiKey ? [] : ['VITE_GEMINI_API_KEY is not set, so slides use plain text and the awards slide is skipped.'],
  };
}

let cached: AppConfig | undefined;
export function appConfig(): AppConfig {
  cached ??= readConfig(import.meta.env as EnvSource);
  return cached;
}

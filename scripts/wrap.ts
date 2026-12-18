import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { build } from 'vite';
import { DEFAULT_GEMINI_MODEL } from '../src/config/lookback';
import { withCache, type CacheStore, type CallCounter } from '../src/engine/ai/cache';
import { createGeminiClient, type LlmClient } from '../src/engine/ai/gemini';
import { buildFacts } from '../src/engine/ai/interpret';
import { computeGroupStats } from '../src/engine/analytics/group';
import { plannedChapters } from '../src/engine/story/build';
import { buildLookback, readChat } from '../src/engine/pipeline';
import { ChatError } from '../src/engine/types';
import type { Deck } from '../src/ui/deck';

const CHATS = 'chats';
const DECK_FILE = '.lookback/deck.json';
const BUILD_DIR = '.lookback/build';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { year: { type: 'string' }, 'no-ai': { type: 'boolean', default: false }, 'ai-file': { type: 'string' }, facts: { type: 'string' } },
});

try {
  process.loadEnvFile('.env');
} catch {}

function pickChat(): string {
  if (positionals[0]) return positionals[0];
  const files = existsSync(CHATS)
    ? readdirSync(CHATS)
        .filter((f) => /\.(txt|zip)$/i.test(f) && !f.startsWith('.'))
        .map((f) => join(CHATS, f))
        .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)
    : [];
  if (!files[0]) {
    console.error(`No chat found. Export the group from WhatsApp (Export chat › Without media) and put the file in ${CHATS}/.`);
    process.exit(1);
  }
  return files[0];
}

function fileStore(path: string): CacheStore {
  const data: Record<string, string> = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  return {
    get: (k) => data[k],
    set: (k, v) => {
      data[k] = v;
      writeFileSync(path, JSON.stringify(data));
    },
  };
}

function slugify(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'lookback';
}

function inline(html: string, dir: string): string {
  const read = (src: string) => readFileSync(join(dir, src.replace(/^\//, '')), 'utf8');
  return html
    .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/g, (_, src: string) => `<script type="module">${read(src).replace(/<\/script/gi, '<\\/script')}</script>`)
    .replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/g, (_, href: string) => `<style>${read(href).replace(/<\/style/gi, '<\\/style')}</style>`);
}

const file = pickChat();
const n = (x: number) => x.toLocaleString('en-US');

try {
  console.log(`Reading ${file}`);
  const chat = readChat(new Uint8Array(readFileSync(file)), basename(file));

  const year = values.year === 'all' ? null : values.year ? Number(values.year) : undefined;
  if (values.facts) {
    const stats = computeGroupStats(chat, year);
    writeFileSync(values.facts, JSON.stringify({ chapters: plannedChapters(stats), facts: buildFacts(stats, chat) }, null, 1));
    console.log(`Facts written to ${values.facts}. Write the answer as JSON and run again with --ai-file <answer.json>.`);
    process.exit(0);
  }

  const aiFile = values['ai-file'];
  const apiKey = process.env.VITE_GEMINI_API_KEY;
  const useAi = !aiFile && !values['no-ai'] && !!apiKey;
  const calls: CallCounter = { network: 0, cached: 0 };
  mkdirSync(CHATS, { recursive: true });
  const model = process.env.VITE_GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const fromFile: LlmClient | null = aiFile ? { generateJson: async <T,>() => JSON.parse(readFileSync(aiFile, 'utf8')) as T } : null;
  const llm = fromFile ?? (useAi ? withCache(createGeminiClient({ apiKey: apiKey!, model }), fileStore(join(CHATS, '.ai-cache.json')), `lookback:${model}`, calls) : null);

  const result = await buildLookback(chat, {
    year,
    llm,
    onProgress: (p) => console.log(`  ${p.detail}`),
  });
  if (result.aiError) console.log(`  Gemini was unavailable (${result.aiError}), so slides use plain text.`);
  if (useAi) console.log(`  Gemini: ${calls.network} call${calls.network === 1 ? '' : 's'} sent, ${calls.cached} from cache`);
  if (aiFile) console.log(`  Copy from ${aiFile}, no AI calls made`);
  for (const d of result.ai?.dropped ?? []) console.log(`  dropped ${d.field}: ${d.reason}`);

  const deck: Deck = {
    groupName: result.stats.groupName,
    year: result.stats.scope.year,
    from: result.stats.scope.from,
    to: result.stats.scope.to,
    aiUsed: !!result.ai,
    generatedAt: new Date().toISOString(),
    chapters: result.chapters,
  };
  mkdirSync('.lookback', { recursive: true });
  writeFileSync(DECK_FILE, JSON.stringify(deck));

  process.env.LOOKBACK_DECK = resolve(DECK_FILE);
  await build({
    configFile: resolve('vite.config.ts'),
    logLevel: 'warn',
    publicDir: false,
    build: {
      outDir: BUILD_DIR,
      emptyOutDir: true,
      assetsInlineLimit: 100_000_000,
      cssCodeSplit: false,
      modulePreload: false,
      rollupOptions: { output: { codeSplitting: false } },
    },
  });

  const slug = slugify(`${deck.groupName ?? basename(file).replace(/\.\w+$/, '')}${deck.year && !deck.groupName?.includes(String(deck.year)) ? `-${deck.year}` : ''}`);
  const outDir = join('websites', slug);
  mkdirSync(outDir, { recursive: true });
  const html = inline(readFileSync(join(BUILD_DIR, 'index.html'), 'utf8'), BUILD_DIR).replace('<title>Lookback</title>', `<title>${(deck.groupName ?? 'Lookback').replace(/[<>&"]/g, '')} · Lookback</title>`);
  writeFileSync(join(outDir, 'index.html'), html);
  rmSync(BUILD_DIR, { recursive: true, force: true });

  console.log(`\n${result.chapters.length} slides · ${n(result.stats.totals.messages)} messages · ${result.stats.totals.activeMembers} people`);
  console.log(`Open: ${resolve(outDir, 'index.html')}  (${Math.round(html.length / 1024)} KB, one file)`);
} catch (e) {
  console.error(e instanceof ChatError ? e.message : e);
  process.exit(1);
}

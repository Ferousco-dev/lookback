import { readChat } from './pipeline';
import { ChatError, type ParsedChat, type ProgressEvent } from './types';

export type WorkerRequest = { file: File };
export type WorkerResponse =
  | { type: 'progress'; event: ProgressEvent }
  | { type: 'done'; chat: ParsedChat }
  | { type: 'error'; code: string; message: string };

const post = (msg: WorkerResponse) => (self as unknown as Worker).postMessage(msg);

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  try {
    const bytes = new Uint8Array(await e.data.file.arrayBuffer());
    post({ type: 'done', chat: readChat(bytes, e.data.file.name, (event) => post({ type: 'progress', event })) });
  } catch (err) {
    post({
      type: 'error',
      code: err instanceof ChatError ? err.code : 'unknown',
      message: err instanceof ChatError ? err.message : 'Something went wrong while reading the chat.',
    });
  }
};

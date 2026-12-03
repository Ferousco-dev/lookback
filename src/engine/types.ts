export type MediaKind = 'image' | 'video' | 'audio' | 'sticker' | 'gif' | 'document' | 'contact' | 'location' | 'poll' | 'unknown';

export interface ChatMessage {
  ts: number;
  author: string;
  kind: 'text' | 'media' | 'deleted' | 'missing';
  text: string;
  media?: MediaKind;
  edited?: boolean;
}

export type SystemEventType = 'created' | 'added' | 'joined' | 'left' | 'removed' | 'renamed' | 'icon' | 'description' | 'call' | 'other';

export interface SystemEvent {
  ts: number;
  type: SystemEventType;
  text: string;
  actor?: string;
  subjects?: string[];
}

export type Platform = 'android' | 'ios';
export type DateOrder = 'dmy' | 'mdy' | 'ymd';

export interface ParsedChat {
  messages: ChatMessage[];
  events: SystemEvent[];
  platform: Platform;
  dateOrder: DateOrder;
  groupName?: string;
  sourceFile: string;
  unparsedLines: number;
}

export type ProgressStage = 'reading' | 'parsing' | 'analysing' | 'interpreting' | 'stories' | 'done';
export interface ProgressEvent {
  stage: ProgressStage;
  detail: string;
}
export type ProgressFn = (e: ProgressEvent) => void;

export class ChatError extends Error {
  constructor(
    public code: 'not-a-chat' | 'too-large' | 'empty' | 'not-a-zip',
    message: string,
  ) {
    super(message);
    this.name = 'ChatError';
  }
}

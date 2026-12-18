import { mkdirSync, writeFileSync } from 'node:fs';
import { renderChat, sampleMessages } from '../tests/fixtures/sample-chat';

mkdirSync('chats', { recursive: true });
writeFileSync('chats/sample-swe.txt', renderChat(sampleMessages(), 'ios'));
console.log('Wrote chats/sample-swe.txt (made-up members, for testing)');

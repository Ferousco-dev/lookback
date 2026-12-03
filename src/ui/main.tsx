import './lookback.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import deck from 'virtual:lookback-deck';
import { Player } from './Player';

function Empty() {
  return (
    <main className="stage">
      <div className="empty">
        <h1>No chat yet</h1>
        <p>Put your WhatsApp export in the chats folder, then run:</p>
        <code>npm run wrap</code>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode>{deck?.chapters.length ? <Player deck={deck} /> : <Empty />}</StrictMode>);

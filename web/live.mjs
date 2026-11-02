// Live updates: listens to /api/events and reconnects when the connection drops (a laptop waking up, a server restart).

/**
 * Calls `onEvent` with every event the server sends. `EventSourceImpl` is the browser's EventSource (tests pass a
 * stand-in). Returns `{ close }`.
 */
export function createLive({ url = '/api/events', onEvent, EventSourceImpl = globalThis.EventSource, retryMs = 2000, setTimer = setTimeout }) {
  const listeners = [];
  let source = null;
  let closed = false;

  function connect() {
    listeners.push(onEvent);
    source = new EventSourceImpl(url);
    source.onmessage = message => {
      const event = JSON.parse(message.data);
      for (const listener of listeners) listener(event);
    };
    source.onerror = () => {
      source.close();
      if (!closed) setTimer(connect, retryMs);
    };
  }

  connect();
  return {
    close() {
      closed = true;
      source?.close();
    },
  };
}

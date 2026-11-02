// Live updates over Server-Sent Events: every change to a task is pushed to every open board.

export function createEvents() {
  const clients = new Set();

  function subscribe(request, response) {
    response.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
    response.write(': connected\n\n');
    clients.add(response);
    request.on('close', () => clients.delete(response));
  }

  /** `{ type: 'created' | 'updated' | 'deleted' | 'restored', task }` */
  function emit(event) {
    const line = `data: ${JSON.stringify(event)}\n\n`;
    for (const client of clients) client.write(line);
  }

  function close() {
    for (const client of clients) client.end();
    clients.clear();
  }

  return { subscribe, emit, close };
}

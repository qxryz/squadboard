// Talking to the server. Who you are is picked in the top bar and kept in this browser.

export const currentUser = () => localStorage.getItem('squad.user') || 'u1';

async function call(method, path, payload) {
  const response = await fetch(path, {
    method,
    headers: { 'content-type': 'application/json', 'x-squad-user': currentUser() },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(value.error || `请求失败（${response.status}）`), { status: response.status, body: value });
  return value;
}

export const api = {
  tasks: (query = {}) => call('GET', `/api/tasks?${new URLSearchParams(query)}`),
  task: id => call('GET', `/api/tasks/${id}`),
  users: () => call('GET', '/api/users'),
  create: fields => call('POST', '/api/tasks', fields),
  update: (id, patch) => call('PATCH', `/api/tasks/${id}`, patch),
  remove: id => call('DELETE', `/api/tasks/${id}`),
  restore: id => call('POST', `/api/tasks/${id}/restore`),
  comment: (id, text) => call('POST', `/api/tasks/${id}/comments`, { body: text }),
};

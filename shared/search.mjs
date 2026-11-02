// Search over task titles and descriptions. Case and punctuation do not matter.

/** Lower case, with punctuation dropped (keeps the symbols people search for: + # . -). */
export function normalize(text) {
  return String(text ?? '').toLowerCase().replace(/[^a-z0-9\s+#.-]/g, '').replace(/\s+/g, ' ').trim();
}

/** Whether a task matches a search query. */
export function matches(task, query) {
  const pattern = new RegExp(normalize(query), 'i');
  return pattern.test(normalize(`${task.title} ${task.description ?? ''}`));
}

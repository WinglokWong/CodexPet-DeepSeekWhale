// Never forward prompts, tool arguments/results, credentials or transcript paths.
// No stdout: hooks must not add instructions or change Codex decisions.
import { mkdir, writeFile, rename } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { EVENT_STATES } from './state.mjs';
const timer = setTimeout(() => process.exit(0), 1500);
try {
  let input = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
    input += chunk;
    if (input.length > 4 * 1024 * 1024) process.exit(0);
  }
  const data = JSON.parse(input);
  if (Object.hasOwn(EVENT_STATES, data.hook_event_name) && typeof data.session_id === 'string' && !data.agent_id) {
    const directory = process.env.CODEX_PET_EVENTS_DIR || fileURLToPath(new URL('../.pet-state/events/', import.meta.url));
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const target = `${directory}/${Date.now()}-${randomUUID()}.json`;
    const record = { event: data.hook_event_name, session: data.session_id.slice(0, 200), at: Date.now(), failed: data.tool_response?.isError === true };
    await writeFile(target + '.tmp', JSON.stringify(record), { mode: 0o600 });
    await rename(target + '.tmp', target);
  }
} catch { /* Pet unavailable or malformed input must never block the user's work. */ }
clearTimeout(timer);

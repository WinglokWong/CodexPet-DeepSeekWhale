export const EVENT_STATES = {
  SessionStart: null, UserPromptSubmit: 'thinking', PreToolUse: 'working',
  PostToolUse: 'thinking', PermissionRequest: 'waiting', PreCompact: 'result',
  PostCompact: 'thinking', Stop: 'success', Interrupt: null, SessionEnd: null,
};
// PermissionRequest also covers automatic review; it does not prove a human prompt is visible.
const labels = { thinking: 'Codex 正在思考…', working: 'Codex 正在工作…', waiting: 'Codex 正在处理权限请求…', result: 'Codex 正在整理上下文…', success: '这一轮完成啦！', error: '工具执行遇到问题' };
export class PetState {
  sessions = new Map();
  revision = 0;
  previous = '';
  accept(event, now = Date.now()) {
    if (!event || typeof event.session !== 'string' || event.session.length > 200 ||
        !Object.hasOwn(EVENT_STATES, event.event) || !Number.isFinite(event.at) ||
        event.at > now + 5000 || now - event.at > 30 * 60_000) return false;
    const old = this.sessions.get(event.session);
    if (old && old.at > event.at) return false;
    let state = EVENT_STATES[event.event];
    if (event.event === 'PostToolUse' && event.failed === true) state = 'error';
    this.sessions.set(event.session, { state, at: event.at });
    return true;
  }
  snapshot(now = Date.now()) {
    for (const [key, value] of this.sessions) {
      const ttl = value.state === 'success' || value.state === 'error' ? 10_000 : 30 * 60_000;
      if (now - value.at > ttl) this.sessions.delete(key);
    }
    const active = [...this.sessions.values()].filter(x => x.state);
    const priority = { waiting: 4, working: 3, thinking: 3, result: 3, error: 2, success: 1 };
    active.sort((a, b) => priority[b.state] - priority[a.state] || b.at - a.at);
    const state = active[0]?.state ?? null;
    const task = state ? labels[state] : null;
    const signature = JSON.stringify([state, task]);
    if (signature !== this.previous) { this.previous = signature; this.revision++; }
    return { state, task, messageKey: state ? 'status.' + state : null, ts: this.revision };
  }
}

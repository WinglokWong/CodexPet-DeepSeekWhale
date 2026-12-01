// Menu reads only wait for local file metadata, never the Codex subprocess.
function createTrustCache({ fingerprint, query, onChange = () => {}, now = Date.now, ttlMs = 10000, retryMs = 2000 }) {
  let key, cached, pending;
  async function get() {
    let next;
    try { next = await fingerprint(); } catch { key = undefined; cached = undefined; return false; }
    if (next !== key) { key = next; cached = undefined; }
    if (cached && now() < cached.expires) return cached.trusted;
    if (!pending) {
      const startedKey = key;
      pending = Promise.resolve().then(query).then(async trusted => {
        // Recheck changes made while the subprocess was running.
        const current = await fingerprint();
        if (key === startedKey && current === startedKey) cached = { trusted: trusted === true, expires: now() + ttlMs };
      }).catch(() => {
        if (key === startedKey) cached = { trusted: false, expires: now() + retryMs };
      }).finally(() => { pending = undefined; onChange(); });
    }
    return false;
  }
  return { get };
}
module.exports = { createTrustCache };

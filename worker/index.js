// Cloudflare Worker for gd.gdbattle.workers.dev.
// Serves the built game from static assets, and a small national ranking API backed by D1:
//   GET  /api/ranking          -> top 50 and the total count
//   POST /api/ranking          -> {name, score, title, code, lead} ; returns the entry's rank
// The HR rating is always recomputed here from the GD score, so a client can only send points.

const MAX_SCORE = 6000; // far above what a full game can reach; anything higher is rejected
const NAME_MAX = 12;

// Same curve as hr() in src/game.js, without the old 130.0 ceiling.
function rating(score) {
  const s = Math.max(0, score);
  const v = s <= 1020 ? 300 + s * 500 / 1020 : s <= 1250 ? 800 + (s - 1020) * 200 / 230 : 1000 + (s - 1250) * 300 / 250;
  return Math.floor(v + 1e-7) / 10;
}

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

async function ready(db) {
  await db.exec('CREATE TABLE IF NOT EXISTS ranking (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, score INTEGER NOT NULL, rating REAL NOT NULL, title TEXT NOT NULL, code TEXT NOT NULL, lead INTEGER NOT NULL, created INTEGER NOT NULL)');
  await db.exec('CREATE INDEX IF NOT EXISTS ranking_score ON ranking (score DESC, id ASC)');
}

function clean(text, max) {
  return String(text ?? '').normalize('NFKC').replace(/[\u0000-\u001f\u007f<>&"'`\\]/g, '').trim().slice(0, max);
}

async function top(db) {
  const { results } = await db.prepare('SELECT name, score, rating, title, lead FROM ranking ORDER BY score DESC, id ASC LIMIT 50').all();
  const total = await db.prepare('SELECT COUNT(*) AS n FROM ranking').first('n');
  return json({ top: results, total });
}

async function submit(db, request) {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad json' }, 400); }
  const score = Number(body.score);
  if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) return json({ error: 'bad score' }, 400);
  const name = clean(body.name, NAME_MAX);
  if (!name) return json({ error: 'name required' }, 400);
  const title = clean(body.title, 20) || '—';
  const code = clean(body.code, 8).replace(/[^0-9]/g, '') || '0';
  const lead = Number(body.lead) === 1 ? 1 : 0;
  const now = Date.now();
  const res = await db.prepare('INSERT INTO ranking (name, score, rating, title, code, lead, created) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(name, score, rating(score), title, code, lead, now).run();
  const id = res.meta.last_row_id;
  const rank = await db.prepare('SELECT COUNT(*) AS n FROM ranking WHERE score > ? OR (score = ? AND id < ?)').bind(score, score, id).first('n');
  const total = await db.prepare('SELECT COUNT(*) AS n FROM ranking').first('n');
  return json({ rank: rank + 1, total, rating: rating(score) });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/ranking') return env.ASSETS.fetch(request);
    if (!env.DB) return json({ error: 'ranking unavailable' }, 503);
    await ready(env.DB);
    if (request.method === 'GET') return top(env.DB);
    if (request.method === 'POST') return submit(env.DB, request);
    return json({ error: 'method' }, 405);
  }
};

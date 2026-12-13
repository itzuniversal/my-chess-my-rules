// My Chess My Rules — engine server.
// Runs the official Stockfish binary and answers search requests from the game over HTTP.
// No dependencies: plain Node 18+.
//
//   GET  /        -> { ok, engine, busy, queued }
//   POST /search  -> body { moves, multipv?, depth?, movetime?, skill? }
//                    reply { engine, best, lines: [{ multipv, depth, score: {cp}|{mate}, pv: [...] }] }
//
// Settings (environment variables):
//   PORT              port to listen on (default 8080)
//   STOCKFISH_PATH    path to the Stockfish binary (default "stockfish")
//   ENGINES           how many Stockfish processes run side by side (default 1)
//   THREADS           CPU threads per process (default 1)
//   HASH_MB           hash table size per process in MB (default 64)
//   ALLOWED_ORIGINS   comma-separated sites allowed to call this server, or * (default *)
//   MAX_DEPTH         deepest search a request may ask for (default 24)

"use strict";
const http = require("http");
const { spawn } = require("child_process");

const PORT = +process.env.PORT || 8080;
const STOCKFISH = process.env.STOCKFISH_PATH || "stockfish";
const ENGINES = Math.max(1, +process.env.ENGINES || 1);
const THREADS = Math.max(1, +process.env.THREADS || 1);
const HASH_MB = Math.max(16, +process.env.HASH_MB || 64);
const MAX_DEPTH = Math.max(1, +process.env.MAX_DEPTH || 24);
const MAX_MOVETIME = 3000;
const MAX_MULTIPV = 256;
const MAX_QUEUE = 60;
const ORIGINS = (process.env.ALLOWED_ORIGINS || "*").split(",").map(s => s.trim()).filter(Boolean);

const MOVES_RE = /^(?:[a-h][1-8][a-h][1-8][qrbn]?(?: [a-h][1-8][a-h][1-8][qrbn]?){0,999})?$/;

/* ---------------- one Stockfish process ---------------- */
class UciEngine {
  constructor(id) {
    this.id = id;
    this.name = "Stockfish";
    this.busy = false;
    this.start();
  }
  start() {
    this.alive = true;
    this.listeners = new Set();
    this.proc = spawn(STOCKFISH, [], { stdio: ["pipe", "pipe", "inherit"] });
    let buf = "";
    this.proc.stdout.on("data", chunk => {
      buf += chunk;
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (line.startsWith("id name ")) this.name = line.slice(8);
        for (const l of [...this.listeners]) l(line);
      }
    });
    this.proc.on("exit", code => {
      this.alive = false;
      console.error(`engine ${this.id} exited (${code}); restarting in 1s`);
      for (const l of [...this.listeners]) l("bestmove (none)");
      setTimeout(() => this.start(), 1000);
    });
    this.proc.on("error", err => console.error(`engine ${this.id}: ${err.message}`));
    this.ready = this.waitFor("uciok", () => this.send("uci")).then(() => {
      this.send(`setoption name Threads value ${THREADS}`);
      this.send(`setoption name Hash value ${HASH_MB}`);
      return this.waitFor("readyok", () => this.send("isready"));
    });
  }
  send(cmd) { if (this.alive) this.proc.stdin.write(cmd + "\n"); }
  waitFor(word, kick) {
    return new Promise(resolve => {
      const l = line => { if (line === word || line.startsWith("bestmove")) { this.listeners.delete(l); resolve(); } };
      this.listeners.add(l);
      kick();
    });
  }
  async search({ moves, multipv, depth, movetime, skill }) {
    await this.ready;
    return new Promise(resolve => {
      const lines = {};
      const guard = setTimeout(() => this.send("stop"), (movetime || 0) + 15000);
      const giveUp = setTimeout(() => {   // engine stuck or dead: never leave a request hanging
        this.listeners.delete(onLine);
        resolve({ engine: this.name, best: null, lines: [], error: "engine timeout" });
      }, (movetime || 0) + 25000);
      const onLine = line => {
        if (line.startsWith("info") && line.includes(" pv ") && !line.includes("bound")) {
          const k = +(line.match(/ multipv (\d+)/) || [0, 1])[1];
          const d = +(line.match(/ depth (\d+)/) || [0, 0])[1];
          const sc = line.match(/ score (cp|mate) (-?\d+)/);
          if (sc) lines[k] = { multipv: k, depth: d, score: { [sc[1]]: +sc[2] }, pv: line.split(" pv ")[1].split(" ") };
        } else if (line.startsWith("bestmove")) {
          clearTimeout(guard); clearTimeout(giveUp);
          this.listeners.delete(onLine);
          resolve({ engine: this.name, best: line.split(" ")[1], lines: Object.values(lines).sort((a, b) => a.multipv - b.multipv) });
        }
      };
      this.listeners.add(onLine);
      this.send(`setoption name MultiPV value ${multipv}`);
      this.send(`setoption name Skill Level value ${skill}`);
      this.send(`position startpos${moves ? " moves " + moves : ""}`);
      this.send(movetime ? `go movetime ${movetime}` : `go depth ${depth}`);
    });
  }
}

/* ---------------- pool + queue ---------------- */
const pool = Array.from({ length: ENGINES }, (_, i) => new UciEngine(i));
const queue = [];
function pump() {
  for (const eng of pool) {
    if (eng.busy || !queue.length) continue;
    const job = queue.shift();
    eng.busy = true;
    eng.search(job.params)
      .then(job.resolve, job.reject)
      .finally(() => { eng.busy = false; pump(); });
  }
}
function enqueue(params) {
  if (queue.length >= MAX_QUEUE) return Promise.reject(Object.assign(new Error("busy"), { status: 503 }));
  return new Promise((resolve, reject) => { queue.push({ params, resolve, reject }); pump(); });
}

/* ---------------- request checking ---------------- */
function cleanParams(body) {
  const moves = typeof body.moves === "string" ? body.moves.trim().replace(/\s+/g, " ") : "";
  if (!MOVES_RE.test(moves)) throw Object.assign(new Error("moves must be UCI moves like \"e2e4 e7e5\""), { status: 400 });
  const int = (v, lo, hi, dflt) => Number.isFinite(+v) && v !== null && v !== "" ? Math.min(hi, Math.max(lo, Math.round(+v))) : dflt;
  const movetime = body.movetime != null ? int(body.movetime, 10, MAX_MOVETIME, 0) : 0;
  return {
    moves,
    multipv: int(body.multipv, 1, MAX_MULTIPV, 1),
    depth: int(body.depth, 1, MAX_DEPTH, 12),
    movetime,
    skill: int(body.skill, 0, 20, 20),
  };
}

// simple per-visitor rate limit: 40 searches per 10 seconds
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now(), h = hits.get(ip) || { start: now, n: 0 };
  if (now - h.start > 10000) { h.start = now; h.n = 0; }
  h.n++;
  hits.set(ip, h);
  return h.n > 40;
}
setInterval(() => { const now = Date.now(); for (const [ip, h] of hits) if (now - h.start > 60000) hits.delete(ip); }, 60000).unref();

/* ---------------- HTTP ---------------- */
function cors(req, res) {
  const origin = req.headers.origin;
  if (ORIGINS.includes("*")) res.setHeader("Access-Control-Allow-Origin", "*");
  else if (origin && ORIGINS.includes(origin)) { res.setHeader("Access-Control-Allow-Origin", origin); res.setHeader("Vary", "Origin"); }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Max-Age", "86400");
}
function send(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
}

http.createServer((req, res) => {
  cors(req, res);
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  const path = (req.url || "/").split("?")[0];

  if (req.method === "GET" && (path === "/" || path === "/health")) {
    return send(res, 200, { ok: true, engine: pool[0].name, busy: pool.filter(e => e.busy).length, queued: queue.length });
  }
  if (req.method === "POST" && path === "/search") {
    const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
    if (rateLimited(ip)) return send(res, 429, { error: "Too many requests. Slow down a little." });
    let body = "";
    req.on("data", c => { body += c; if (body.length > 20000) req.destroy(); });
    req.on("end", () => {
      let params;
      try { params = cleanParams(JSON.parse(body || "{}")); }
      catch (e) { return send(res, e.status || 400, { error: e.message }); }
      enqueue(params).then(r => send(res, 200, r), e => send(res, e.status || 500, { error: e.message }));
    });
    return;
  }
  send(res, 404, { error: "Not found" });
}).listen(PORT, () => console.log(`engine server on :${PORT} using ${STOCKFISH} (${ENGINES} x ${THREADS} threads, ${HASH_MB} MB hash)`));

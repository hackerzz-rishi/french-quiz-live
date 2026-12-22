"use strict";
const http = require("http");
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 3000;
const MAX_CLIENTS = 400;       // whole server
const MAX_PER_ROOM = 30;       // players in one room code
const MAX_MSG = 4096;          // bytes per message
const MAX_PRESENCE = 2048;     // bytes of presence per client
const MAX_GAMES = 5000;        // open game codes kept in memory
const GAME_IDLE_MS = 60 * 60 * 1000;   // an empty game is forgotten after 1 hour
const UNJOINED_MS = 10 * 60 * 1000;    // a code nobody ever joined is forgotten after 10 minutes

// Game codes are created by the server and kept here. Joining any other code is refused,
// so a typo can never drop someone into a stranger's room.
const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // no 0/o, 1/l/i look-alikes
const CODE_RE = /^[a-hjkmnp-z2-9]{5}$/;
const games = new Map(); // code -> { createdAt, lastActive, joined }

const app = express();
app.disable("x-powered-by");
app.get("/healthz", (_req, res) => res.type("text").send("ok"));
app.post("/api/games", (_req, res) => {
  pruneGames();
  // when full, drop the oldest game that has nobody in it; games with players are never dropped
  if (games.size >= MAX_GAMES) {
    let oldest = null;
    for (const [code, g] of games) if (members(code).length === 0 && (!oldest || g.lastActive < oldest[1].lastActive)) oldest = [code, g];
    if (!oldest) return res.status(503).json({ error: "busy" });
    games.delete(oldest[0]);
  }
  let code = null;
  for (let k = 0; k < 50 && !code; k++) {
    let c = "";
    for (let i = 0; i < 5; i++) c += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
    if (!games.has(c)) code = c;
  }
  if (!code) return res.status(503).json({ error: "busy" });
  const now = Date.now();
  games.set(code, { createdAt: now, lastActive: now, joined: false });
  res.status(201).json({ code });
});
app.get("/api/games/:code", (req, res) => {
  const code = String(req.params.code || "").trim().toLowerCase();
  if (!CODE_RE.test(code) || !games.has(code)) return res.status(404).json({ error: "not_found" });
  res.set("Cache-Control", "no-store").json({ code, players: members(code).length });
});
// ---- Azure Speech: the browser gets a short-lived token, never the key ----
// Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION (e.g. centralindia) on the host.
app.set("trust proxy", 1); // Render sits behind one proxy; gives the real visitor IP for the limit below
const TOKEN_TTL_MS = 9 * 60 * 1000;      // Azure tokens last 10 minutes; reuse one for 9
const TOKEN_LIMIT_PER_MIN = 20;          // token requests per visitor per minute
let speechToken = null;                  // { token, region, at }
const tokenHits = new Map();             // ip -> count in the current minute
setInterval(() => tokenHits.clear(), 60000).unref();
app.get("/api/speech/token", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const key = (process.env.AZURE_SPEECH_KEY || "").trim();
  const region = (process.env.AZURE_SPEECH_REGION || "").trim().toLowerCase();
  if (!key || !/^[a-z0-9]+$/.test(region)) return res.status(503).json({ error: "not_configured" });
  const hits = (tokenHits.get(req.ip) || 0) + 1;
  tokenHits.set(req.ip, hits);
  if (hits > TOKEN_LIMIT_PER_MIN) return res.status(429).json({ error: "slow_down" });
  try {
    if (!speechToken || speechToken.region !== region || Date.now() - speechToken.at > TOKEN_TTL_MS) {
      const r = await fetch("https://" + region + ".api.cognitive.microsoft.com/sts/v1.0/issueToken", {
        method: "POST", headers: { "Ocp-Apim-Subscription-Key": key, "Content-Length": "0" }, signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) throw new Error("Azure answered " + r.status);
      speechToken = { token: await r.text(), region, at: Date.now() };
    }
    const left = Math.floor((TOKEN_TTL_MS - (Date.now() - speechToken.at)) / 1000);
    res.json({ token: speechToken.token, region, expiresInSec: Math.max(60, left) });
  } catch (e) {
    console.error("speech token failed:", e.message);
    res.status(502).json({ error: "token_failed" });
  }
});

app.use(express.static(path.join(__dirname, "public"), { maxAge: "5m" }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws", maxPayload: MAX_MSG });

let nextId = 1;
const clients = new Map(); // id -> {id, ws, presence, alive}

function roomOf(c) {
  const rc = c.presence && c.presence.rc;
  return typeof rc === "string" && rc ? rc : null;
}
function members(rc) {
  const out = [];
  for (const c of clients.values()) if (roomOf(c) === rc) out.push(c);
  return out;
}
function snapshotFor(me) {
  const rc = roomOf(me);
  const list = [{ peer: me.id, isMe: true, sameTab: true, kind: "viewer", presence: me.presence }];
  if (rc) for (const c of members(rc)) if (c !== me) {
    list.push({ peer: c.id, isMe: false, sameTab: false, kind: "viewer", presence: c.presence });
  }
  return list;
}
function send(c, obj) {
  if (c.ws.readyState === 1) c.ws.send(JSON.stringify(obj));
}
function pushRoom(rc, extra) {
  const seen = new Set();
  if (rc) for (const c of members(rc)) { seen.add(c); send(c, { type: "peers", peers: snapshotFor(c) }); }
  if (extra && !seen.has(extra)) send(extra, { type: "peers", peers: snapshotFor(extra) });
}

wss.on("connection", (ws) => {
  if (clients.size >= MAX_CLIENTS) { ws.close(1013, "busy"); return; }
  const c = { id: "p" + (nextId++).toString(36), ws, presence: {}, alive: true };
  clients.set(c.id, c);
  send(c, { type: "hello", id: c.id, now: Date.now() });
  ws.on("pong", () => { c.alive = true; });
  ws.on("message", (data) => {
    c.alive = true;
    let m;
    try { m = JSON.parse(data.toString()); } catch (_) { return; }
    if (!m || m.type !== "presence" || !m.patch || typeof m.patch !== "object") return;
    const before = roomOf(c);
    const next = Object.assign({}, c.presence);
    for (const k of Object.keys(m.patch).slice(0, 20)) {
      if (m.patch[k] === null) delete next[k]; else next[k] = m.patch[k];
    }
    if (JSON.stringify(next).length > MAX_PRESENCE) return;
    const after = typeof next.rc === "string" ? next.rc.slice(0, 40) : null;
    if (after) next.rc = after;
    if (after && after !== before) {
      if (!games.has(after)) { send(c, { type: "error", code: "no_game" }); return; }
      if (members(after).length >= MAX_PER_ROOM) { send(c, { type: "error", code: "room_full" }); return; }
    }
    c.presence = next;
    const rc = roomOf(c);
    touch(rc); touch(before);
    if (rc && games.has(rc)) games.get(rc).joined = true;
    if (before && before !== rc) pushRoom(before);
    pushRoom(rc, c);
  });
  ws.on("close", () => {
    const rc = roomOf(c);
    clients.delete(c.id);
    touch(rc);
    if (rc) pushRoom(rc);
  });
  ws.on("error", () => {});
});

function touch(rc) { const g = rc && games.get(rc); if (g) g.lastActive = Date.now(); }
function pruneGames() {
  const now = Date.now();
  for (const [code, g] of games) {
    const idle = now - g.lastActive;
    if ((idle > GAME_IDLE_MS || (!g.joined && idle > UNJOINED_MS)) && members(code).length === 0) games.delete(code);
  }
}
setInterval(pruneGames, 60000).unref();

// drop dead connections (also keeps proxies from closing idle sockets)
setInterval(() => {
  for (const c of clients.values()) {
    if (!c.alive) { c.ws.terminate(); continue; }
    c.alive = false;
    try { c.ws.ping(); } catch (_) {}
  }
}, 25000);

server.listen(PORT, () => console.log("French quiz live on port " + PORT));
module.exports = { server, games, pruneGames, MAX_GAMES };

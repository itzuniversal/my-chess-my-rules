# My Chess My Rules

A chess game with your own boards, pieces and sounds, bots (including Sonflower), premoves,
and a live Stockfish eval with chess.com-style move ratings.

The game runs **real Stockfish 19** on a server when one is set up, and Stockfish 19 Lite
inside the browser when it isn't (or when the server can't be reached).

```
index.html        the game
config.js         where the game finds the Stockfish server
assets/           boards, pieces, sounds
build_assets.py   rebuilds assets/themes.js and assets/pieces.js after you add boards or pieces
server/           the Stockfish engine server (Node + official Stockfish 19)
render.yaml       one-click setup for the server on Render
```

## Putting it online

You need two free accounts: **GitHub** (holds the code and hosts the game) and **Render**
(runs the Stockfish server).

### 1. Put the code on GitHub
1. Sign up at github.com.
2. Create a new **public** repository called `my-chess-my-rules` (no README).
3. Push this folder to it.

### 2. Start the Stockfish server on Render
1. Sign up at render.com with your GitHub account.
2. **New + → Blueprint**, pick the `my-chess-my-rules` repository, then **Apply**.
   Render reads `render.yaml`, downloads the official Stockfish 19 release and starts the server.
   The first build takes a few minutes.
3. When it's live, open `https://<your-service>.onrender.com/health`.
   You should see `"engine":"Stockfish 19 ..."`.

**Which plan?** `render.yaml` picks **Starter** (about $7/month). The **Free** plan also works,
but it goes to sleep after 15 minutes without visitors (the first move then waits up to a
minute while it wakes up) and it's very slow at chess. To use Free, change `plan: starter` to
`plan: free` in `render.yaml` before step 2.

### 3. Point the game at the server
Edit `config.js`:
```js
window.MCMR_CONFIG = {
  engineServer: "https://<your-service>.onrender.com",
};
```
Commit and push.

### 4. Turn on the website
In the GitHub repository: **Settings → Pages → Build and deployment → Deploy from a branch**,
branch `main`, folder `/ (root)`, **Save**. After a minute the game is at
`https://<your-github-name>.github.io/my-chess-my-rules/`.

### 5. Lock the server to your game
In Render, open the service → **Environment**, set `ALLOWED_ORIGINS` to
`https://<your-github-name>.github.io` and save. Now other websites can't use your server.

## Server settings

Set these in Render → Environment.

| Setting | Default | What it does |
|---|---|---|
| `ENGINES` | 1 | Stockfish processes running side by side (more = more players at once) |
| `THREADS` | 1 | CPU threads per process (more = stronger, needs a bigger plan) |
| `HASH_MB` | 64 | Memory per process |
| `MAX_DEPTH` | 24 | Deepest search a request may ask for |
| `ALLOWED_ORIGINS` | `*` | Sites allowed to use the server |

The server also limits each visitor to 40 searches per 10 seconds.

## How the game uses the server

`POST /search` with `{ "moves": "e2e4 e7e5", "multipv": 2, "depth": 18 }` (optionally
`movetime` in ms and `skill` 0–20) returns Stockfish's best move and its top lines.
`GET /health` reports which engine is running.

- Live eval: depth 18, top 2 lines (depth 14 in the browser).
- Bots: Stockfish's Skill Level and depth per bot; Sonflower asks for every legal move
  (depth 10) and plays the lowest-rated one.
- If the server stops answering, the game switches to the browser engine and keeps going.

# My Chess My Rules

**chess.com but free.** No account, no subscription, no "you've used your 1 free game review today." Just open it and play.

**▶ Play it here: https://itzuniversal.github.io/my-chess-my-rules/**

Oh, and **evil Levy is in this game.** Play badly in front of him and he will laser every piece off the board and blow the board up. You have been warned.

---

## What's in it

### Real Stockfish 19, live, in your browser
- A live eval bar that updates every move, running Stockfish 19 right inside the page (nothing to install).
- Every move gets rated with chess.com-style icons, using chess.com's own published cutoffs: **Brilliant, Great, Best, Excellent, Good, Book, Inaccuracy, Mistake, Miss, Blunder, Interesting, Forced.**
- Brilliant follows chess.com's real rules: you have to actually sacrifice a piece, it has to be (nearly) the best move, and you can't already be completely winning.
- **Book moves** come from the full lichess opening database, and the game tells you the name of the opening you're in.
- When you play a Brilliant, a giant glowing shockwave rolls across the board and knocks every piece.

### Bots that play like humans
The bots use **Maia 3**, a neural network trained on millions of real human games. They don't play like an engine that's been told to blunder sometimes; they make the moves (and the mistakes) actual players at that rating make. They also take human amounts of time to think: quick on obvious moves, long on hard ones, and weaker bots take longer.

| Bot | Rating | Vibe |
|---|---|---|
| **Pip** | 400 | 4 years old. Knows the horsey jumps. Hangs everything. |
| **Marigold** | 900 | Queen out early, cheap tricks, loose pieces. |
| **Thorn** | 1500 | Grumpy club regular. Punishes your loose pieces. |
| **Ironbark** | 2100 | Calm, patient, rarely blunders. Talks like a wise old tree. |
| **Sonflower** | ?? | Runs Stockfish on every move, then plays the *worst* one. Coached by Zach. |
| **GothamChess** | 3000 | Vienna, London, Scandi, King's Indian, Grünfeld. Every. Single. Game. Fully voiced. |
| **Witty Alien** | 2400 | Farms brilliants. Alien Gambit whenever he can. Rips his shirt off. Fully voiced. |
| **Anguished Levy** | 3000...? | See below. |
| **Stockfish** | 3000 | Full strength. No personality, no mistakes. Good luck. |

The fan bots (GothamChess, Witty Alien, Anguished Levy) are parodies made by fans. They are **not made, endorsed or affiliated** with Levy Rozman or Witty Alien.

### Evil Levy (Anguished Levy)
He plays like GothamChess, chats like GothamChess, and is fine. Until you do something stupid. Then he loses it.

Things that set him off (there are a lot):
- missing mate in one five times, or taking the queen when you had mate
- hovering over the right move and then playing a different one
- undoing a good move to play a worse one, or undoing a blunder to play the *same* blunder
- playing musical chairs with your pieces
- the bongcloud, walking your king around, moving your queen 5 times in the opening
- stalemating him when you were winning, or drawing a won game
- hanging your queen, "sacrifices" that are really donations, spite checks
- not playing en passant (google it)
- premoving a blunder, thinking for 30 seconds and then blundering, spamming undo, going AFK
- ...and more

He warns you first. Then his eyes start glowing, his picture catches fire, he screams at you (with real voice lines), lasers every single piece off the board, shatters the board like glass, and wins **by Forced Checkmate.**

He'll also rage at other bots in Bot vs Bot. Put him against Pip and watch.

### Everything else
- **37 boards and 40 piece sets** to pick from, plus custom move sounds.
- **Premoves** that work like chess.com's, including stacking several.
- Smooth piece movement, capture effects, motion blur on the opponent's moves, the little tilt when you drag a piece, and a check highlight that looks like chess.com's.
- **Bot vs Bot**: pick any two bots and watch them go at it (Slow, Normal or Fast).
- **Copy game**: copy any game as PGN to paste into any analysis board.
- Takebacks (bots might have something to say about it).
- The game updates itself: when a new version goes up, open tabs reload to it automatically.

---

## For the person running it

### Files
```
index.html        the whole game
config.js         optional: where to find a Stockfish server (empty = run in the browser)
assets/           boards, pieces, sounds, rating icons, bot pictures and voices
publish.py        stamps a new version and pushes it live
build_assets.py   rebuilds assets/themes.js and assets/pieces.js after adding boards or pieces
server/           optional Stockfish server (Node), not needed
render.yaml       optional one-click setup for that server on Render
LEVY_LINES.md     Levy's lines and the file name each recording goes in
WITTY_LINES.md    Witty Alien's lines and the file name each recording goes in
```

### Publishing a change
```
python publish.py "what changed"
```
That stamps a new version, commits, and pushes to GitHub. GitHub Pages puts it live in about a minute, and anyone with the game open gets the new version automatically.

### Adding boards or pieces
Drop the files into `assets/boards/` or `assets/pieces/<set name>/` (same file names as the other sets), then run `python build_assets.py` and publish.

### Adding voice lines
Bot lines can be voiced by dropping an MP3 with the right name into the bot's folder (`assets/levy/`, `assets/witty/`). `LEVY_LINES.md` and `WITTY_LINES.md` list every line and its file name. A line without a recording just shows as text.

### The optional server
The game runs everything in the browser and doesn't need a server. If you ever want Stockfish running on a server instead (for example on weak phones), `server/` and `render.yaml` set that up on Render, and you point `config.js` at it.

## Credits
- **Stockfish 19** (GPL-3.0), loaded from unpkg.
- **Maia 3** by the CSSLab at the University of Toronto (maiachess.com, GPL-3.0), loaded from their public GitHub, running on ONNX Runtime Web.
- **Opening names and book moves** from the lichess chess-openings database.
- Boards, pieces, sounds, rating icons and voice lines are this project's own.

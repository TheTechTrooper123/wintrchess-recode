# Übergabe: schach-analyse

Stand: 20.12.2026. Diese Übergabe beschreibt das Projekt, den aktuellen Stand
und die nächsten Schritte für einen neuen Agenten.

## 1. Ziel und Repo

- Eigenes Repo: `https://github.com/TheTechTrooper123/wintrchess-recode`
  (Branch `main`).
- Die Oberfläche (Frontend) steht zuerst. Alles läuft im Browser, ohne Server
  und ohne Datenbank.
- Lizenz: GPL-3.0 (`LICENSE` liegt bei).
- Live: `https://schach-analyse.ddnsfree.com` (Dynu-Domain), außerdem
  `https://wintrchess-recode-till12.vercel.app`.

## 2. Was schon fertig ist

Alle Änderungen sind committet und gepusht. Letzter Commit: `e02abc6`.

- Vite + React 18 + TypeScript + Zustand.
- Brett mit Drag & Drop und Klick-Zügen, Zugliste, Übersicht, dunkles Layout.
- Partie laden per PGN oder FEN, zwei Beispielpartien.
- Stockfish 17 Lite als Web Worker (`public/engines/stockfish-17-lite-single.js`
  + `.wasm`).
- Live-Bewertung der aktuellen Stellung, Bewertungsbalken links vom Brett,
  bester Zug als Pfeil, Engine-Panel.
- Ganze Partie analysieren: Zug-Klassifizierung (Brillant bis Grober Fehler),
  Genauigkeit, Fortschritt, Tiefenauswahl.
- Brett drehen, Tastatursteuerung (Pfeiltasten), deutsche Oberfläche.
- **Chess.com-Tab** in `LoadGameDialog.tsx`: Benutzername, Monat, Jahr, Suche,
  Klick auf eine Partie lädt sie. Neuer Code: `src/lib/chesscom.ts`.
- **Startstellung nach Laden**: `loadGame` setzt `currentNodeId` auf die
  Wurzel. Unter dem Brett gibt es Knöpfe `⏮ Anfang`, `◀ Zurück`, `▶ Vor`,
  `⏭ Ende` (`BoardPanel.tsx`, Store-Funktion `step`).
- **Spieler unten**: Bei Chess.com-Partien wird das Brett automatisch gedreht,
  wenn der gesuchte Name `game.black` ist (nicht `game.white`), also sitzt der
  gesuchte Spieler unten. Feld `flipped?: boolean` in `LoadedGame`.
- **Bewertungsbalken-Fix**: `loadGame`/`newGame` leeren `realtimeLines`, aber
  die Effekt-Abhängigkeiten von `useRealtimeAnalysis` änderten sich nicht
  (Wurzel-FEN bleibt die Startstellung). Lösung: Zähler `gameVersion` im Store,
  wird bei `loadGame` und `newGame` erhöht und ist in den Effekt-Abhängigkeiten.

### Chess.com-Zugriff (wichtig)

- **Lokal (dev)**: Das Vite-Plugin `chessComProxy()` in `vite.config.ts` leitet
  `/chesscom-api/...` per `curl` mit Browser-User-Agent an
  `https://api.chess.com` weiter. Erlaubt sind nur `/pub/player/<name>` und
  `/pub/player/<name>/games/<jjjj>/<mm>`. Läuft für `dev` und `preview`.
- **Produktion (Vercel)**: `chesscom.ts` ruft im Produktions-Build zuerst
  `https://api.chess.com` direkt im Browser auf. Das funktioniert mit normalen
  Browsern. Cloudflare blockiert dagegen „HeadlessChrome“ und Server-IPs.
- **Kein Server-Proxy auf Vercel**: Ein Versuch mit `/api/chesscom` plus
  `vercel.json`-Rewrite (Commit `cb1a860`) schlug fehl: Cloudflare antwortet
  Vercel-Server-IPs mit 403-Challenge, auch mit `curl`-Fallback. Deshalb in
  `e02abc6` zurückgerollt. Es gibt keine `api/` und keine `vercel.json` mehr.
- Der Proxy-Pfad bleibt in Produktion nur als Fallback in `chesscom.ts` stehen.

## 3. Hosting auf Vercel

- Konto: `https://vercel.com/till12`, Login in der CLI: `thetechtrooper123`,
  Team/Slug `till12`.
- Projekt: `till12/wintrchess-recode`
  (`prj_aNAg5pe69djK2LjzH1UUv9NaVoK5`).
- GitHub-Repo `TheTechTrooper123/wintrchess-recode` ist verbunden
  (Production Branch `main`). Ein Push löst ein Deploy aus.
- Produktion: `https://wintrchess-recode-till12.vercel.app`
  (Deployment `wintrchess-recode-vw7urkmma-till12.vercel.app`).
- Custom Domain: `schach-analyse.ddnsfree.com` (Dynu, Domain-ID `16248123`),
  CNAME an der Wurzel auf `cname.vercel-dns.com` (TTL 600). In Vercel
  verifiziert, HTTPS funktioniert. Das Dynu-Konto hat ein Free-Limit von 4
  Domains; aktuell sind 4 belegt (discord-index-api, sudoku-game,
  market-watchlist, schach-analyse).
- Dynu-API-Key liegt in `/home/tills/dev/tool-box/.env`
  (`DYNU_API_KEY`), das Verwaltungsskript ist
  `/home/tills/dev/tool-box/projekt_manager.sh`.
- Deployment-Schutz (Vercel Authentication) ist ausgeschaltet, sonst wäre die
  Seite nur mit Login erreichbar.
- `.vercel/` ist lokal vorhanden und in `.gitignore`. `.env*` wird von Vercel
  ignoriert (dort steht `.env.local` mit `VERCEL_OIDC_TOKEN`).
- Framework wird als Vite erkannt: Build `npm run build`, Ausgabe `dist`, Node 26.

## 4. Dateien, die man kennen muss

```
projektordner/
  vite.config.ts            Dev-/Preview-Server + Chess.com-Proxy (curl)
  src/store.ts              Zustand-Store: Knoten, Spielernamen, flipped,
                            gameVersion, step(), loadGame(), newGame()
  src/App.tsx               Kopfzeile, Tastatur, Layout; ruft
                            useRealtimeAnalysis()
  src/hooks/useRealtimeAnalysis.ts   Live-Engine; deps inkl. gameVersion
  src/hooks/useAnalysis.ts           Analyse der ganzen Partie
  src/lib/chesscom.ts       Chess.com-API holen (DEV: Proxy, Prod: direkt)
  src/lib/engine.ts         Stockfish-Worker; getRealtimeEngine() = Singleton
  src/components/BoardPanel.tsx      Brett, Eval-Balken, Spielerleisten,
                                     Navigationsknöpfe
  src/components/LoadGameDialog.tsx  PGN/FEN laden; setzt flipped
  src/components/ChessComSearch.tsx  Chess.com-Suche im Dialog
  src/styles.css            Layout, .eval-bar, .nav-controls/.nav-btn
  src/core/                 Analyse-Logik in wenigen Modulen:
                            constants.ts, types.ts, tree.ts, chess.ts,
                            openings.ts, analysis/ (Klassifizierung,
                            Genauigkeit, Stellungssicherheit)
  public/engines/           Stockfish 17 Lite (JS + WASM)
```

## 5. Starten und prüfen

```sh
npm install
npm run dev       # http://localhost:5173
npm run build     # tsc --noEmit && vite build
```

- `npm run build` läuft grün durch.
- Der lokale Proxy braucht `curl` auf dem System.
- Umgebung: Linux, Node v26, Chromium unter `/usr/bin/chromium`. Kein Xvfb;
  Tests liefen headless über CDP-WebSocket-Skripte in `/tmp` (wegwerfbar).
- Für Tests gegen die Chess.com-API im headless Chromium einen normalen
  Chrome-User-Agent setzen (`--user-agent=...`), sonst blockiert Cloudflare
  „HeadlessChrome“.

## 6. Was geprüft ist und was nicht

Geprüft:

- Lokal (headless Chromium): Laden startet bei der Startstellung (32 Figuren,
  „Startstellung“), Vor/Zurück und Anfang/Ende funktionieren, Knopf-Zustände
  stimmen.
- Lokal: Chess.com-Suche „hikaru“ → Partie „Luxeix – Hikaru“ mit Schwarz unten
  (Hikaru unten); „Hikaru – Luxeix“ mit Hikaru unten.
- Lokal: Nach Laden einer Partie Eval-Text „+0.3“, Balkenhöhe ca. 52,8 %,
  Engine-Panel liefert Linien.
- Live auf Vercel (`https://wintrchess-recode-till12.vercel.app`, headless
  Chromium mit normalem Chrome-User-Agent): Chess.com-Suche „hikaru“ → 549
  Partien, Partie lädt mit 32 Figuren, Hikaru unten, Eval +0.3, Engine Tiefe
  12, keine Fehler. WASM wird mit `application/wasm` ausgeliefert.
- Live auf der Dynu-Domain (`https://schach-analyse.ddnsfree.com`, gleicher
  Test): 550 Partien gefunden, Partie lädt mit 32 Figuren, Hikaru unten, Eval
  +0.3, Engine Tiefe 12, keine Fehler. DNS zeigt per CNAME auf
  `cname.vercel-dns.com`.
- Keine `console.log`-Reste in `src`.

**Nicht** visuell angesehen:

- Das Aussehen des Bewertungsbalkens nach dem Fix. Falls es falsch aussieht:
  `.eval-bar` in `src/styles.css` anpassen (20 px breit, `.eval-white` mit
  Gradient und `transition: height`).

## 7. Nächste Schritte

1. Auf Rückmeldung des Nutzers warten. Mögliche Erweiterungen: PGN-Varianten,
   Brett-/Figuren-/Pfeil-Einstellungen, Mobil-Layout.
2. Bei Problemen mit Chess.com: zuerst `src/lib/chesscom.ts`,
   `vite.config.ts` (lokal) und den live-Status prüfen. Direkte Browser-Aufrufe
   brauchen einen normalen Browser-User-Agent.
3. Bei Problemen mit Vercel: `vercel whoami` muss `thetechtrooper123` zeigen,
   `vercel teams ls` das Team `till12`. Falls ein anderer Login aktiv ist, mit
   `vercel login` als das richtige Konto anmelden.

## 8. Hinweise für den nächsten Agenten

- Immer im Projektordner `/home/tills/dev/chess` arbeiten (Ausnahme:
  wegwerfbare Dateien in `/tmp`).
- Antworten auf Deutsch, kurz und einfach.
- Commits im Repo mit Footer:
  `🤖 Generated with Codebuff` und `Co-Authored-By: Codebuff <noreply@codebuff.com>`.
- Wenn der Store per `import("/src/store.ts")` in der Browser-Konsole geladen
  wird, entsteht durch HMR eine zweite Modulinstanz. Für Prüfungen lieber das
  DOM lesen.
- react-chessboard 4.7.3: Bei gedrehtem Brett steht das weiße Feld h1 oben
  links. Richtige Prüfung: weißer König e1 liegt über e8 → Brett ist gedreht.
- Layout: `totalWidth = boardSize + 28` passt zu Eval-Balken (20 px)
  plus Abstand (8 px).

# Übergabe: wintrchess-recode

Stand: 20.12.2026. Diese Übergabe beschreibt das Projekt, den aktuellen Stand
und die nächsten Schritte für einen neuen Agenten.

## 1. Ziel und Repo

- `wintrcat/wintrchess` wird in ein eigenes Repo neu geschrieben:
  `https://github.com/TheTechTrooper123/wintrchess-recode` (Branch `main`).
- Die Oberfläche (Frontend) steht zuerst. Alles läuft im Browser, ohne Server
  und ohne Datenbank.
- Lizenz: GPL-3.0 (geerbt von WintrChess, `LICENSE` liegt bei).

## 2. Was schon fertig ist

Bisheriger Stand (Commit `552946b`, gepusht):

- Vite + React 18 + TypeScript + Zustand, alles in `wintrchess-recode/`.
- Brett mit Drag & Drop und Klick-Zügen, Zugliste, Übersicht, dunkles Layout.
- Partie laden per PGN oder FEN, zwei Beispielpartien.
- Stockfish 17 Lite als Web Worker (`public/engines/stockfish-17-lite-single.js`
  + `.wasm`).
- Live-Bewertung der aktuellen Stellung, Bewertungsbalken links vom Brett,
  bester Zug als Pfeil, Engine-Panel.
- Ganze Partie analysieren: Zug-Klassifizierung (Brillant bis Grober Fehler),
  Genauigkeit, Fortschritt, Tiefenauswahl.
- Brett drehen, Tastatursteuerung (Pfeiltasten), deutsche Oberfläche.

Noch **nicht committet und nicht gepusht** (Änderungen im Arbeitsverzeichnis):

- **Chess.com-Tab** in `LoadGameDialog.tsx`: Benutzername, Monat, Jahr, Suche,
  Klick auf eine Partie lädt sie. Neuer Code: `src/lib/chesscom.ts`.
- **Chess.com-Proxy** in `vite.config.ts`: Plugin `chessComProxy()` leitet
  `/chesscom-api/...` per `curl` an `https://api.chess.com` weiter, weil
  Chess.com CORS blockiert und Node-Anfragen abweist. Läuft für `dev` und
  `preview`. Nur Pfade für `/pub/player/<name>` und
  `/pub/player/<name>/games/<jjjj>/<mm>` sind erlaubt.
- **Startstellung nach Laden**: `loadGame` setzt `currentNodeId` auf die
  Wurzel. Unter dem Brett gibt es Knöpfe `⏮ Anfang`, `◀ Zurück`, `▶ Vor`,
  `⏭ Ende` (`BoardPanel.tsx`, Store-Funktion `step`).
- **Spieler unten**: Bei Chess.com-Partien wird das Brett automatisch gedreht,
  wenn der gesuchte Name `game.black` ist (nicht `game.white`), also sitzt der
  gesuchte Spieler unten. Neues Feld `flipped?: boolean` in `LoadedGame`.
- **Bewertungsbalken-Fix**: `loadGame`/`newGame` leeren `realtimeLines`, aber
  die Effekt-Abhängigkeiten von `useRealtimeAnalysis` änderten sich nicht
  (Wurzel-FEN bleibt die Startstellung). Lösung: Zähler `gameVersion` im Store,
  wird bei `loadGame` und `newGame` erhöht und ist in den Effekt-Abhängigkeiten.

## 3. Dateien, die man kennen muss

```
wintrchess-recode/
  vite.config.ts            Dev-/Preview-Server + Chess.com-Proxy (curl)
  src/store.ts              Zustand-Store: Knoten, Spielernamen, flipped,
                            gameVersion, step(), loadGame(), newGame()
  src/App.tsx               Kopfzeile, Tastatur, Layout; ruft
                            useRealtimeAnalysis()
  src/hooks/useRealtimeAnalysis.ts   Live-Engine; deps inkl. gameVersion
  src/hooks/useAnalysis.ts           Analyse der ganzen Partie
  src/lib/chesscom.ts       Chess.com-API holen (Proxy zuerst in DEV)
  src/lib/engine.ts         Stockfish-Worker; getRealtimeEngine() = Singleton
  src/components/BoardPanel.tsx      Brett, Eval-Balken, Spielerleisten,
                                     Navigationsknöpfe
  src/components/LoadGameDialog.tsx  PGN/FEN/Chess.com laden; setzt flipped
  src/styles.css            Layout, .eval-bar, .nav-controls/.nav-btn
  src/core/                 Analyse-Logik aus WintrChess (GPL, nicht ändern
                            ohne Grund)
  public/engines/           Stockfish 17 Lite (JS + WASM)
```

## 4. Starten und prüfen

```sh
cd wintrchess-recode
npm install
npm run dev       # http://localhost:5173
npm run build     # tsc --noEmit && vite build
```

- `npm run build` läuft grün durch.
- Der Proxy braucht `curl` auf dem System. Ohne `curl` schlägt der Chess.com-Tab
  fehl.
- Umgebung: Linux, Node v26, Chromium unter `/usr/bin/chromium`. Kein Xvfb;
  Tests liefen headless über CDP-WebSocket-Skripte in `/tmp` (nicht Teil des
  Repos, wegwerfbar).

## 5. Was geprüft ist und was nicht

Geprüft (headless Chromium, DOM gelesen):

- Laden startet bei der Startstellung (32 Figuren, „Startstellung“), Vor/Zurück
  und Anfang/Ende funktionieren, Knopf-Zustände stimmen.
- Chess.com-Suche „hikaru“: Partie „Luxeix – Hikaru“ → Schwarz unten, also
  Hikaru unten; Partie „Hikaru – Luxeix“ → Hikaru unten.
- Nach Laden einer Partie: Eval-Text „+0.3“, Balkenhöhe ca. 52,8 %,
  Engine-Panel liefert Linien („Stockfish 17 Lite · Tiefe 12 …“).
- Keine `console.log`-Reste in `src`.

**Nicht** visuell angesehen:

- Das Aussehen des Bewertungsbalkens nach dem Fix. Der Nutzer wurde gebeten,
  es im Browser anzusehen. Falls es falsch aussieht: `.eval-bar` in
  `src/styles.css` anpassen (20 px breit, `.eval-white` mit Gradient und
  `transition: height`).

## 6. Nächste Schritte

1. Die offenen Änderungen committen und nach `origin main` pushen (der Nutzer
   hat das noch nicht verlangt).
2. Auf Rückmeldung warten. Mögliche Erweiterungen: PGN-Varianten,
   Brett-/Figuren-/Pfeil-Einstellungen, Mobil-Layout.
3. Bei Problemen mit dem Chess.com-Proxy zuerst `vite.config.ts` und
   `src/lib/chesscom.ts` prüfen. Der Proxy funktioniert nur im Vite-Server
   (`dev`/`preview`), nicht auf einem statischen Host.

## 7. Hinweise für den nächsten Agenten

- Immer im Projektordner `/home/tills/dev/chess` arbeiten (Ausnahme:
  wegwerfbare Dateien in `/tmp`).
- Antworten auf Deutsch, kurz und einfach.
- Wenn der Store per `import("/src/store.ts")` in der Browser-Konsole geladen
  wird, entsteht durch HMR eine zweite Modulinstanz. Für Prüfungen lieber das
  DOM lesen.
- react-chessboard 4.7.3: Bei gedrehtem Brett steht das weiße Feld h1 oben
  links. Richtige Prüfung: weißer König e1 liegt über e8 → Brett ist gedreht.
- Layout: `totalWidth = boardSize + 28` passt zu Eval-Balken (20 px)
  plus Abstand (8 px).

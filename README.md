# Schach-Analyse (wintrchess-recode)

Eine lokale, neu geschriebene Frontend-Fassung auf Basis von
[WintrChess](https://github.com/wintrcat/wintrchess). Schachpartien werden
komplett im Browser analysiert: Stockfish 17 Lite läuft als Web Worker, und die
Zug-Bewertung (Klassifizierung und Genauigkeit) läuft ohne Server.

## Funktionen

- Brett mit Drag & Drop und Klick-Zügen (inkl. Umwandlung)
- Partie laden per PGN oder FEN, zwei Beispielpartien
- Live-Bewertung der aktuellen Stellung mit Stockfish (Web Worker)
- Bewertungsbalken, bester Zug als Pfeil, Engine-Hauptvarianten
- Ganze Partie analysieren: Zug-Klassifizierung (Brillant, Nur-Zug, Bester Zug,
  Exzellent, Okay, Ungenauigkeit, Fehler, Grober Fehler, Theorie, Erzwungen)
- Genauigkeit pro Spieler und Übersicht der Klassifizierungen
- Zugliste mit Bewertung und Genauigkeit, Navigation mit Klick und Pfeiltasten
- Brett drehen, Suchtiefe der Engine wählen

## Starten

Voraussetzungen: Node.js 18 oder neuer.

```sh
npm install
npm run dev
```

Der Entwicklungsserver läuft danach auf der Adresse, die Vite ausgibt
(Standard: http://localhost:5173).

Produktions-Build:

```sh
npm run build
npm run preview
```

## Aufbau

```
src/
  core/                 Analyse-Logik und Typen, übernommen aus dem
                        Paket "shared" von WintrChess
    constants/          Classification, PieceColour, EngineVersion, ...
    types/              StateTreeNode, EngineLine, Evaluation, ...
    lib/reporter/       Klassifizierung, Genauigkeit, Erwartungswert
    lib/utils/          Schach-Hilfsfunktionen
    resources/          Eröffnungsdatenbank und Startlinien (JSON)
  lib/
    engine.ts           Stockfish-Worker-Anbindung
    analysis.ts         PGN/FEN einlesen, Analyse und Zusammenfassung
    classifications.ts  Deutsche Namen, Farben und Icons
    samples.ts          Beispielpartien
  hooks/
    useAnalysis.ts          Ablauf der ganzen Partieanalyse
    useRealtimeAnalysis.ts  Live-Bewertung der aktuellen Stellung
  components/           BoardPanel, SidePanel, MoveList, EnginePanel,
                        SummarySection, LoadGameDialog
  store.ts              Zustand-Store
  App.tsx               Kopfzeile, Tastatursteuerung, Layout
public/
  engines/              Stockfish 17 Lite (JS + WASM)
  img/classifications/  Icons für die Zug-Klassifizierung
```

## Wie die Analyse funktioniert

1. Der Client schickt jede Stellung der Hauptvariante an Stockfish im Worker
   (MultiPV 2, gewählte Tiefe).
2. Die Engine-Antworten werden als `EngineLine` an den Knoten des Zugbaums
   (`StateTreeNode`) gehängt.
3. `getGameAnalysis` aus `src/core/lib/reporter` klassifiziert jeden Zug und
   berechnet die Genauigkeit.
4. Die Oberfläche zeigt Bewertung, Zugliste, Genauigkeit und Übersicht an.

## Herkunft und Lizenz

Dieses Projekt ist eine eigenständige Neufassung, die auf Code und Ideen von
[WintrChess](https://github.com/wintrcat/wintrchess) von wintrcat aufbaut.
Die Analyse-Logik in `src/core` und die Engine-Dateien in `public/engines`
stammen aus diesem Projekt. WintrChess steht unter der GNU General Public
License v3.0. Deshalb steht auch dieses Projekt unter GPL-3.0 (siehe
`LICENSE`). Die Engine ist Stockfish 17 (GPL-3.0).

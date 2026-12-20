# Schach-Analyse

Eine lokale Frontend-Anwendung für Schachpartien. Partien werden komplett im
Browser analysiert: Stockfish 17 Lite läuft als Web Worker, und die Zug-Bewertung
(Klassifizierung und Genauigkeit) läuft ohne Server.

## Funktionen

- Brettansicht der geladenen Partie (keine eigenen Züge)
- Partie laden per PGN oder FEN, zwei Beispielpartien
- Partie von Chess.com laden (Benutzername, Monat, Jahr)
- Elo-Zahlen der Spieler aus Chess.com und PGN-Headern
- Live-Bewertung der aktuellen Stellung mit Stockfish (Web Worker)
- Bewertungsbalken, bester Zug als Pfeil, zwei Engine-Hauptvarianten
- Ganze Partie analysieren: Zug-Klassifizierung (Brillant, Großartig, Bester
  Zug, Exzellent, Gut, Buch, Ungenauigkeit, Fehler, Grober Fehler, Erzwungen)
- Genauigkeit pro Spieler, Leistungsschätzung und Übersicht der Klassifizierungen
- Auswertungsgraph mit klickbarem Verlauf über die ganze Partie
- Coach-Feedback zu jedem Zug und Liste der Schlüsselmomente
- Anzeige-Optionen: Bewertungsbalken, Pfeil, Engine-Zeilen, Coach-Feedback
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
  core/                 Analyse-Logik und Typen
    constants.ts        Classification, PieceColour, EngineVersion, ...
    types.ts            StateTreeNode, EngineLine, Evaluation, ...
    tree.ts             Zugbaum: Knoten suchen, Kette, Züge anhängen
    chess.ts            Schach-Hilfsfunktionen und Bewertungstext
    openings.ts         Eröffnungsnamen
    analysis/           Klassifizierung, Genauigkeit, Erwartungswert,
                        Stellungssicherheit und Bedrohungen
    resources/          Eröffnungsdatenbank (JSON)
  lib/
    engine.ts           Stockfish-Worker-Anbindung
    analysis.ts         PGN/FEN einlesen, Analyse und Zusammenfassung
    classifications.ts  Deutsche Namen, Farben und Icons
    chesscom.ts         Chess.com-API abrufen
    format.ts           Prozentwerte runden
    samples.ts          Beispielpartien
  hooks/
    useAnalysis.ts          Ablauf der ganzen Partieanalyse
    useRealtimeAnalysis.ts  Live-Bewertung der aktuellen Stellung
  components/           BoardPanel, SidePanel, MoveList, EnginePanel,
                        SummarySection, LoadGameDialog, ChessComSearch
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
3. `getGameAnalysis` aus `src/core/analysis/report.ts` klassifiziert jeden
   Zug und berechnet die Genauigkeit.
4. Die Oberfläche zeigt Bewertung, Zugliste, Genauigkeit und Übersicht an.

## Lizenz

Dieses Projekt steht unter der GNU General Public License v3.0 (siehe
`LICENSE`). Die Engine ist Stockfish 17 (GPL-3.0).

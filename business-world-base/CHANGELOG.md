# Änderungsprotokoll

## Entwicklungsstand 2026-12-24

- Menü in klar getrennte Charaktererstellung und Firmengründung aufgeteilt.
- Firmengründung zeigt den gewählten Charakternamen getrennt vom Firmennamen.
- Vorhandener Spielstand wird vor dem Ersetzen ausdrücklich bestätigt.
- Gespeicherte Konfiguration und Charakteroptionen werden validiert.
- Texteingaben werden beim Rendern HTML-sicher ausgegeben.
- Fehler in der Einstellungszuordnung behoben: Grafikqualität, Sichtweite und Mausempfindlichkeit ändern jeweils nur ihren eigenen Wert.
- Menü- und Shopdarstellung für schmale Viewports überarbeitet.
- Windows-Startskript prüft gezielt die benötigten Pakete und meldet Installationsfehler.
- End-to-end Playwright-Test erweitert; wegen nicht verfügbarer npm-Registry konnte er in dieser Umgebung noch nicht ausgeführt werden.

## Noch nicht umgesetzt

Online-Multiplayer, persistente serverseitige Spielstände, filmisches Intro, Audio-System, mobile Touch-Steuerung, Restaurant- und Müllabfuhr-Gameplay, Fahrzeuge, Mitarbeitersystem, Kredite, Grundstücksausbau und Franchises sind weiterhin offene Entwicklungsaufgaben. Siehe `CHECKLIST.md`.

## 2026-12-24 – Verwaltungs- und Simulationsausbau
- Neues Save-Format mit Migration aus `bw1` und separaten Privat-/Firmenkonten.
- Erste Simulationslogik für Supermarkt, Restaurant und Müllabfuhr.
- Dashboard (Taste B): Firmengründung, Personal, Kapitaltransfer, Kredite, Grundstücke, Fahrzeuge, Aufträge, Upgrades und Franchises.
- Touch-Bewegungssteuerung und Touch-Kamerasteuerung.
- Multiplayer-WebSocket-Client mit Reconnect-/Heartbeat-Logik und dokumentiertem Serverprotokoll; ohne Server noch nicht online spielbar.
- Neue isolierte Tests für Geschäfts- und Finanzlogik.

## 2026-12-24 – Local Multiplayer and playable branch loops
- Added a dependency-free Node.js WebSocket room server (`server/index.mjs`) with room codes, player IDs, host state, movement validation, chat, ready status, health endpoint and local disk persistence.
- Connected the browser lobby to the local room server and added remote player representations.
- Added separate procedural interiors and branch work actions for supermarket, restaurant and waste collection.
- Added a drivable starter car with fuel and repair costs.
- Added first story intro, procedural ambient music, synthesized sound effects and persistent volume controls.
- Updated the Windows double-click launcher to start the multiplayer server before Vite.
- Added two-client multiplayer integration tests and deployment limitations documentation.
- Public authentication, database-backed saves, complete vehicle physics and full cinematic assets remain open.

## Choice-based café dialogue prototype
- Added a reusable dialogue panel with clickable response choices and keyboard dismissal (Escape/X); no microphone or live AI conversation is used.
- Added a café owner interaction near the town café and a German drink menu (coffee, latte macchiato, cappuccino).
- Added order confirmation, personal-balance checks, payment deduction, save persistence and insufficient-funds dialogue.
- The café owner is currently a procedural placeholder character; entering a fully furnished café interior, serving animation and drink item/effect remain future work.


## 2026-12-24 – Dialogsystem stabilisiert und mobil geprüft
- Dialog-Komponente auf robuste Schließlogik, Fokusverwaltung, Status-/Guthabenanzeige und Schutz vor mehrfacher Aktionsausführung erweitert.
- Auswahl per 1–4 sowie Schließen per X/Escape ergänzt; Touch-Auswahl bleibt möglich.
- Café-Dialog zeigt das aktuelle Privatguthaben; nach dem Kauf wird der neue Kontostand angezeigt.
- Café-Bestellung wird beim Schließen verworfen, damit keine alte Bestellung versehentlich weiterverwendet wird.
- Isolierter Chromium-Test auf 390×844 bestanden; Wirtschaftssystem- und Multiplayer-Tests erneut bestanden.
- Vollständiger Vite-Build bleibt blockiert, da `npm ci` in der Umgebung wiederholt in ein Timeout lief.
- Dokumentation korrigiert: Die mitgelieferte Stadt nutzt teilweise mittelalterliche KayKit-Assets und ist noch nicht das gewünschte moderne Stadtbild.


## Voice update (2026-12-24)
- Added character voice playback to the choice-based dialogue system.
- Dialogue lines now use the device's German speech engine as a local fallback, with a speaker mute/replay control.
- Added a generated-audio clip integration point for future per-character recordings; no microphone, live AI conversation, or runtime network dependency was added.
- Magnific's free TTS allowance was exhausted for today, so no generated MP3 is falsely included in this package.
- Added automated voice tests for German voice selection, playback, mute, and stop behavior.

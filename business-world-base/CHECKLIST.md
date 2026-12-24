# BUSINESS WORLD – Entwicklungs- und Abnahmecheckliste

**Verbindliche Basis:** vom Nutzer zuletzt hochgeladene `BUSINESS-WORLD-neuer-entwicklungsstand(1).zip`. Die ursprüngliche Three.js-/Rapier-Stadt, Charaktermodelle und Assets bleiben erhalten. Keine Umstellung auf das fremde Replit-/Netlify-Projekt.

## In diesem Stand implementiert
- [x] Getrennte Charaktererstellung und Firmengründung.
- [x] Persistente lokale Einstellungen für Grafik, Sichtweite, Maus- und Audio-Lautstärke.
- [x] Save-Format `business-world-save-v2` mit Migration aus `bw1`.
- [x] Drei Geschäftsarten im Wirtschaftssystem: Supermarkt, Restaurant, Müllabfuhr.
- [x] Privat-/Geschäftskonten, Kapitaltransfer, Finanzjournal, Kredite, Personal, Grundstücke, Upgrades und Franchise-Datenlogik.
- [x] Lagerauffüllung aus dem Geschäftskonto und echte Auftragsaktionen: Supermarktverkauf, Restaurantverkauf und Mülltour mit erforderlichem Müllwagen/Fahrer/Müllwerker.
- [x] Drei separate prozedurale Betriebsräume mit branchenspezifischen Einrichtungsobjekten.
- [x] Fahrbares Starterfahrzeug mit Beschleunigung, Lenken, Rückwärtsfahrt, Tankverbrauch, Tanken und Reparaturkosten.
- [x] Fahrzeugkatalog und Liefer-/Entsorgungsauftragsdaten im Wirtschaftssystem.
- [x] Lokaler Node.js-WebSocket-Server ohne zusätzliche Serverbibliothek.
- [x] Raum erstellen per `NEW`, Raumbeitritt per Code, Kapazitätsgrenze, Spieler-IDs und Host-Zuweisung.
- [x] Synchronisierung von Spielerpositionen mit serverseitiger Begrenzung der Bewegung, Spielerlisten und Ready-Status.
- [x] Multiplayer-Chat, Systemmeldungen, Ping/Pong und begrenzter Reconnect.
- [x] Lokale JSON-Persistenz für Raum-Metadaten, Chat und begrenzten Weltzustand.
- [x] Healthcheck-Endpunkt `/health`.
- [x] Intro-UI mit PC-Nachricht, Story-Dialog, Weiter-/Skip-Funktion.
- [x] Prozedurale Hintergrundmusik und Soundeffekte; optionale Sprachsynthese des Dialogs.
- [x] Erste Touch-Bewegungs- und Kamerasteuerung.
- [x] Café-Dialog mit drei Antwortwegen, Getränkekarte, Guthabenanzeige, Preisbestätigung, Abbuchung und Schließen per X/Escape; keine Mikrofon-/Live-KI.

## Noch offen – nicht als fertig ausgeben

### Online-Multiplayer und Backend
- [ ] Öffentlicher Node.js-Host mit TLS/WSS und Domain.
- [ ] Sichere Konten, Authentifizierung, Sitzungstoken und Rechte.
- [ ] Vollständig autoritative Serverphysik, Kollisionen, Fahrzeuge, Interaktionen, Inventar, Käufe und Wirtschaftstransaktionen.
- [ ] Gemeinsame transaktionale Datenbank für Konten, Firmen, Kontostände, Eigentum und Ledger.
- [ ] Dauerhafter gemeinsamer Speicher bei Neustarts und mehreren Serverinstanzen.
- [ ] Freundes-/Einladungssystem, private Räume, Host-Wechsel und sicheres Resume.
- [ ] Browser-zu-Browser-Test auf zwei unterschiedlichen Internetverbindungen.

### Welt, Grafik und NPC-KI
- [ ] Mittelalterlich/fantasy-orientierte KayKit-Stadtassets und Giebeldach-Architektur durch glaubwürdige moderne Stadtarchitektur ersetzen, ohne die bestehende Spielwelt-/Physikbasis zu beschädigen.
- [ ] Moderne Straßenausstattung, Geschäfte, Fahrzeuge, Schilder und Innenräume mit konsistenter Materialqualität.

### Geschäftsabläufe und NPC-KI
- [ ] Vollständige Kunden-KI mit Bedarf, Wegfindung, Warteschlangen, Kaufentscheidungen und Tagesplänen.
- [ ] Vollständige Mitarbeiter-NPCs mit Navigation, Schichten, Animationen und automatischer Aufgabenausführung.
- [ ] Restaurant-Rezepte, Zutatenketten, Küchenstationen, Bestellwarteschlange und Tischservice.
- [ ] Supermarkt-Kassenablauf, Regale, Warenlieferungen, Lagerlogistik und Kundenschlangen als physische Abläufe.
- [ ] Müllrouten mit Straßenführung, physisch abholbaren Containern, Recyclingstation und KI-Fahrern.
- [ ] Lieferanten, Verkehr, Geschäftsinhaber, Touristen, Sicherheitskräfte und weitere NPC-Rollen.

### Fahrzeuge und Logistik
- [ ] Vollständige Rapier-Fahrzeugphysik mit Kollisionen, Schadensmodell, Reifen und Federung.
- [ ] Fahrzeugauswahl aus gekauftem Fuhrpark statt nur Starterfahrzeug.
- [ ] Physisches Ein-/Aussteigen pro Fahrzeugtyp, Garagen und Fahrzeug-Upgrades.
- [ ] Physisches Laden/Entladen, Paletten, Kisten, Lagerplätze und Lieferketten.
- [ ] KI-Verkehr mit Straßenführung und Reaktion auf Spieler.

### Wirtschaft und Langzeitspiel
- [ ] Serverautorisierte Rechnungen, Steuern, Zinsen, Insolvenz und Marktpreise.
- [ ] Spielerübergreifender Handel, gemeinsamer Firmenbesitz und Mitarbeiter anderer Spieler.
- [ ] Immobilienkarte, Bewertung, Mieteinnahmen, Renovierung, Verkauf und Übernahmen.
- [ ] Nachfrage, Wettbewerb, saisonale Effekte und dynamische Wirtschaft.
- [ ] Mehr Missionen, Events, Verträge und Langzeit-Progression.

### Intro, Audio, UI und Qualität
- [ ] Vollständig animierte 3D-Schlafzimmer-Cutscene mit Charakteranimation, Vorhängen und synchronisierten Dialogen.
- [ ] Professionelle, eigens erstellte Musik, Sprachaufnahmen und Umgebungsgeräusche.
- [ ] Smartphone-Menü, Karte/Minimap, Inventar, Kontakte, Bank, Garage und Missionsübersicht.
- [ ] Vollständige Charakter-Outfits, Animationen und Fahrzeuge für alle Geschäftsarten.
- [ ] Echte iPhone-/Android-Abnahme, Touch-Fahrzeugsteuerung und Performanceprofile.
- [ ] Vollständiger Typecheck, Vite-Produktionsbuild und echte Browser-Tests des Gesamtspiels.
- [x] Isolierter Chromium-Browser-Test des Dialogsystems auf 390×844: Begrüßung, drei Antworten, Guthabenanzeige, Menü-Verzweigung, Bestellbestätigung, einmalige Aktionsausführung, Schließen und Fokuswiederherstellung; keine JavaScript-Fehler.
- [x] Eigene Café-Zahlungstests: gültige Produkte, Cent-genaue Abbuchung, unzureichendes Guthaben, ungültige Artikel/Salden und Schutz vor mehrfacher Abbuchung.
- [ ] Zwei echte Browser-Multiplayer-Tests, Lasttest, Reconnect- und Fehlerbehebung.
- [ ] Unabhängige externe KI-Code-/Spielbewertung; wurde in dieser Arbeitsumgebung nicht durchgeführt.

## Verifizierte Tests in diesem Stand
- [x] `node --experimental-strip-types tests/systems.test.mjs` – bestanden; inklusive neuer Waren-/Betriebsaktionen.
- [x] `node tests/multiplayer.test.mjs` – bestanden; zwei getrennte WebSocket-Clients, Raum erstellen/beitreten, Positionssync, Ready-Status und Chat.
- [x] `node --check server/index.mjs` und `node --check tests/multiplayer.test.mjs` – bestanden.
- [x] `node --experimental-strip-types --check` für geänderte TypeScript-Dateien – Syntaxprüfung bestanden.
- [x] `python -m py_compile test.py` – bestanden.
- [x] Eingangs-ZIP geprüft; ZIP-Integrität bestanden.
- [ ] `npm ci` – erneut versucht, lief in dieser Arbeitsumgebung in ein Timeout; die npm-Pakete sind deshalb nicht vollständig installiert.
- [ ] Vollständiger TypeScript-Typcheck – wegen nicht installierter Three.js-/Rapier-Abhängigkeiten nicht möglich.
- [ ] `npm run build` – nicht möglich: `vite: not found`, weil `npm ci` nicht abgeschlossen wurde. Gesamtspiel-Browser-/Grafiktests deshalb nicht ausführbar.
- [ ] iPhone-/Android-Abnahme – nicht durchgeführt.

## Aktueller Dialog-Update-Testlauf
- [x] `npm test` erneut ausgeführt: Wirtschaftssystem, Café-Zahlungen und Zwei-Client-WebSocket-Test bestanden.
- [x] TypeScript-Syntax/Transpile-Diagnose für alle 15 Dateien in `src/` bestanden.
- [x] `node --check` für Server- und Test-JavaScript bestanden.
- [x] `python -m py_compile test.py` bestanden.
- [x] Dialog-Komponente separat in Chromium bei mobiler Viewportgröße getestet.
- [ ] Vollständiger App-Build und echter In-Game-Test bleiben blockiert, bis npm-Abhängigkeiten installiert sind.

## Bekannte Infrastrukturgrenzen
- Der lokale Node.js-Server ist in der ZIP enthalten und startet mit `START-BUSINESS-WORLD.bat`.
- Öffentlicher Multiplayer benötigt einen separaten Node.js-Host, TLS/WSS und eine Datenbank bzw. persistenten Speicher.
- Im verbundenen Supabase-Konto ist bisher kein Projekt konfiguriert; ein kostenpflichtiges Projekt wird nicht ohne Zustimmung erstellt.
- Das verbundene Replit-/Netlify-Projekt ist nicht die korrekte ZIP-Codebasis und wurde nicht als Ersatz verwendet.

## Änderungsprotokoll
- 2026-12-24: Neue ZIP erneut geprüft. Lokalen Node-WebSocket-Server, Raumcodes, Spielerpositions-Sync, Ready/Chat, Multiplayer-Integrationstest, prozedurale Betriebsräume, branchenspezifische Auftragsaktionen, Starterfahrzeug-Steuerung, Intro-/Audio-Sequenz, Lautstärkeregler, Windows-Starter und Deployment-Dokumentation ergänzt.

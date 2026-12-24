# BUSINESS WORLD

3D-Browser-Aufbauspiel auf Basis des ursprünglichen Three.js-/Rapier-Projekts. Diese Version baut auf der vom Nutzer zuletzt gelieferten `BUSINESS-WORLD-neuer-entwicklungsstand(1).zip` auf. Die vorhandene Three.js-/Rapier-Codebasis und ihre Assets bleiben erhalten; es wird kein fremdes Replit-/Netlify-Projekt als Ersatz verwendet.

## Start unter Windows
1. Node.js 22 LTS installieren: https://nodejs.org
2. ZIP vollständig entpacken.
3. `START-BUSINESS-WORLD.bat` doppelklicken.
4. Beim ersten Start lädt die Datei die Projektpakete. Danach startet sie den lokalen Multiplayer-Server und öffnet das Spiel im Browser.
5. Das Serverfenster bitte geöffnet lassen, solange die lokale Multiplayer-Lobby verwendet wird.

Wenn Windows nachfragt, den Zugriff für private Netzwerke erlauben. Für zwei lokale Browserfenster: Lobby öffnen, mit `NEW` einen Raum erstellen, den angezeigten Code kopieren und im zweiten Browser mit diesem Code beitreten.

### Optional: iPhone und Windows-PC im selben WLAN
- Auf Windows `ipconfig` öffnen und die IPv4-Adresse des WLAN-/LAN-Adapters ablesen (z. B. `192.168.1.25`).
- Auf dem iPhone `http://PC-IP:5173` im Browser öffnen. Windows-Firewall-Zugriff für private Netzwerke erlauben.
- In der Lobby als Server-Adresse `ws://PC-IP:2567/ws` eintragen. Der PC und das iPhone müssen im selben vertrauenswürdigen WLAN sein. Das ist LAN-Multiplayer, noch kein Spiel über das öffentliche Internet.

## Steuerung
- WASD: bewegen · Shift: sprinten · Leertaste: springen
- Maus / Touch: Kamera
- In Gesprächen: Antwort antippen oder 1–4 drücken · X / Escape: schließen
- E: interagieren / Betriebsauftrag erledigen
- F: Geschäft betreten/verlassen oder Fahrzeug betreten/verlassen
- B: Unternehmenszentrale
- M / Escape: Menü
- Im Fahrzeug: R tanken (100 € je 25 %), V reparieren (250 €)
- G: getragenen Karton ablegen

## Bereits ergänzt
- Charakter- und Firmengründung getrennt, Grafik-/Kamera-/Audio-Einstellungen.
- Lokaler Node.js-WebSocket-Server mit Raumcodes, Spielerlisten, Ready-Status, Chat und begrenzter Bewegungssynchronisierung.
- Drei eigene prozedural erzeugte Betriebsräume mit unterschiedlichen Einrichtungen und Aufgaben:
  - Supermarkt: Warenlager auffüllen und Verkäufe durchführen.
  - Restaurant: Mahlzeiten auffüllen und verkaufen.
  - Müllabfuhr: Touren nur mit Müllwagen, Fahrer und Müllwerker abschließen.
- Unternehmensverwaltung: Privat-/Geschäftskonten, Kapitaltransfer, Personal, Kredite, Grundstücke, Upgrades, Franchises, Fahrzeuge und Lieferaufträge.
- Fahrbares Starterfahrzeug mit Beschleunigung, Lenken, Rückwärtsfahrt, Treibstoff und Reparaturkosten.
- Erstes Story-Intro mit PC-Nachricht, Dialog, Skip-Funktion, synthetischer Hintergrundmusik und Soundeffekten.
- Touch-Bewegung und Touch-Kamerasteuerung.
- Café-Dialog mit drei Antwortmöglichkeiten, Getränkekarte, Guthabenanzeige, Preisbestätigung und Abbuchung vom Privatkonto; Dialog ist ohne Mikrofon und ohne Live-KI.

## Tests
- `npm test`: Wirtschafts-/Betriebslogik, Café-Zahlungen und Zwei-Client-WebSocket-Integration.
- `python -m py_compile test.py`: Syntaxprüfung des Browser-Smoke-Tests.
- `npm run build`: Vite-Produktionsbuild.

## Grenzen dieses Entwicklungsstands
Die lokale Zwei-Client-Synchronisierung ist implementiert und mit zwei Node-WebSocket-Clients getestet. Das ist noch kein öffentlich gehosteter Online-Dienst. Für Internet-Multiplayer braucht es einen öffentlich erreichbaren Node.js-Host mit TLS/WSS. Vor einem öffentlichen Release fehlen außerdem sichere Benutzerkonten, vollständige serverautoritative Kollisionen und Wirtschaftsaktionen sowie eine gemeinsame Datenbank für dauerhafte Online-Spielstände. Siehe `DEPLOY-MULTIPLAYER.md` und `CHECKLIST.md`.

**Wichtige Grafikgrenze:** Die mitgelieferten KayKit-Assets und ein Teil der prozeduralen Architektur sind mittelalterlich/fantasy-orientiert. Das entspricht noch nicht dem gewünschten modernen Stadtbild und muss vor einer fertigen Veröffentlichung überarbeitet werden.

Die Innenräume sind prozedural erzeugte Spielbereiche; die Fahrzeugsteuerung ist ein erster Fahr-Prototyp und besitzt noch keine vollständige Fahrzeugphysik mit Kollisionsschäden, Verkehr oder physischem Beladen. Das Intro ist eine animierte UI-Sequenz und ersetzt noch keine vollständig animierte Schlafzimmer-Cutscene mit eigens aufgenommenen Stimmen.


### Character voices
Choice-based NPC dialogue can be spoken aloud. It uses a German device speech voice when available and includes a speaker toggle in the dialogue panel. Generated character recordings can be wired into `src/voice.ts` via the `clips` map and placed under `public/audio/characters/`. The current package does not contain generated AI MP3s: the connected Magnific account's free TTS allowance was exhausted at the time of this build. No microphone or live conversational AI is required.

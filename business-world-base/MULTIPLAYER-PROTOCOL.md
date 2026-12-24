# BUSINESS WORLD – Multiplayer-Protokoll

## Bereits implementiert
- `server/index.mjs`: eigenständiger Node.js-WebSocket-Server ohne zusätzliche Serverbibliothek.
- Raum erstellen (`NEW`), Raum per Code beitreten, maximal 12 Spieler je Raum.
- Serverseitig erzeugte Spieler-IDs und Host-Zuweisung.
- Validierung von Nachrichtentyp, Frame-Größe, Sequenznummer, Zahlenwerten, Koordinaten und maximaler Bewegungsdistanz.
- Synchronisierung von Spielerpositionen, Ready-Status, Chat und Systemmeldungen.
- Ping/Pong, Heartbeat und begrenzter Client-Reconnect.
- Lokale Speicherung von Raumzustand und Chat in `server/data/worlds.json`.
- `/health`-Endpunkt.

## Nachrichten
- Client → Server: `session.join`, `player.input`, `player.ready`, `chat.send`, `world.interact`, `world.state`, `ping`.
- Server → Client: `session.joined`, `room.players`, `player.update`, `player.correct`, `chat.message`, `system`, `world.event`, `error`, `pong`.

## Noch offen vor einem echten öffentlichen Release
- Sichere Konten-/Session-Authentifizierung und Berechtigungen.
- Vollständige serverautoritative Kollisionen, Fahrzeugzustände, Interaktionen, Inventar und Wirtschaftstransaktionen.
- Gemeinsame transaktionale Datenbank für Spielstände, Firmen, Eigentum und Konten.
- Persistenter gemeinsamer Speicher bei mehreren Serverinstanzen.
- TLS-Deployment und Tests über zwei unterschiedliche Internetverbindungen.
- Reconnect/Resume mit sicherem Sitzungstoken, Host-Wechsel und Freundes-/Einladungssystem.

Die lokale Zwei-Client-Integration wird über `npm run test:multiplayer` getestet. Ein bestandener lokaler Test ist kein Nachweis für öffentliches Internet-Multiplayer.

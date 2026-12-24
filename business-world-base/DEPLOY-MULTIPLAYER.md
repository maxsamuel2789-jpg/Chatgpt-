# Multiplayer-Server bereitstellen

## Lokal (in der ZIP enthalten)
- `START-BUSINESS-WORLD.bat` startet `node server/index.mjs` und danach Vite.
- Browser-Lobby: `ws://localhost:2567/ws`.
- Healthcheck: `http://localhost:2567/health`.
- `NEW` erstellt einen Raum und zeigt den sechsstelligen Code an. Andere Codes treten einem bestehenden Raum bei.
- Der lokale Server speichert Raum-Metadaten, Chat und begrenzten Weltzustand in `server/data/worlds.json`.

## Öffentliches Internet
Der Server muss auf einem Node.js-Host laufen, der dauerhafte WebSocket-Verbindungen unterstützt. Ein HTTPS-Reverse-Proxy muss `/ws` auf den Node-Prozess weiterleiten; Spieler verbinden sich dann mit `wss://DEINE-DOMAIN/ws`. Der Prozess verwendet `PORT` (oder `BW_PORT`) und bietet `/health`.

Vor einem öffentlichen Release sind noch erforderlich:
1. Authentifizierung und Konten (der aktuelle Spielername ist noch keine sichere Anmeldung).
2. Gemeinsame Datenbank für Spielstände, Firmen, Konten und Finanzjournal. Die lokale JSON-Datei ist keine Multi-Server-Datenbank.
3. Dauerhafter Speicher für den Server-Host. Flüchtige Host-Dateisysteme verlieren JSON-Daten bei Neustarts/Deployments.
4. Serverseitige Kollisionen, Inventar-/Fahrzeug-/Wirtschaftsaktionen und Anti-Cheat. Aktuell autorisiert der Server Raumbeitritt und begrenzt Spielerbewegungen; er ist noch nicht die vollständige Spielsimulation.
5. TLS, Domain, Rate-Limits, Monitoring, Backup und Lasttests.

**Wichtig:** Die Lobby und Synchronisierung können lokal mit zwei Browserfenstern getestet werden. Das ist noch kein öffentlich erreichbarer Online-Dienst. Trage erst nach dem Deployment die echte `wss://`-Adresse in der Lobby ein. Keine Zugangsdaten oder privaten Tokens in die ZIP schreiben.

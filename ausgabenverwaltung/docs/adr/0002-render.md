# ADR 0002: Render als Plattform für das Deployment

**Status:** Akzeptiert

## Kontext

Die App soll öffentlich erreichbar sein und nach jedem Merge automatisch
aktualisiert werden. Das Projekt hat kein Budget und wird von einer Person
betrieben.

## Entscheidung

Die App läuft als Docker-Container auf Render im kostenlosen Tarif. Sie läuft
dort ohne Datenbank und speichert die Ausgaben im Arbeitsspeicher. Für eine
Demo reicht das.

## Verworfene Alternativen

- **Eigener Server:** Mehr Kontrolle, aber Updates, HTTPS, Neustarts und
  Sicherheit müssten wir selbst übernehmen. Das kostet Zeit und meist Geld.
- **Kubernetes in der Cloud:** Für eine einzelne kleine App zu aufwendig und zu
  teuer. Kubernetes läuft im Projekt deshalb nur lokal mit kind.

## Konsequenzen

- Positiv: Der Betrieb kostet nichts und braucht wenig Aufwand.
- Positiv: Render übernimmt HTTPS, den Build und das Deployment.
- Negativ: Bei jedem Neustart und jedem Deployment gehen die Ausgaben verloren.
- Negativ: Nach 15 Minuten ohne Aufrufe schläft die App ein. Der nächste Aufruf
  dauert dann bis zu einer Minute.
- Negativ: Wir sind von Render abhängig. Weil die App als Docker-Image läuft,
  bleibt ein Wechsel aber möglich.

Für einen echten Einsatz bräuchte es eine PostgreSQL-Datenbank. Dafür muss auf
Render nur `DATABASE_URL` gesetzt werden, der Code bleibt gleich.
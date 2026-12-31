# ADR 0001: PostgreSQL als Datenbank

**Status:** Akzeptiert

## Kontext

Die App speichert Ausgaben. Die Datenmenge ist klein, die Daten sollen aber
einen Neustart überstehen. Ausserdem soll die App später mit mehreren Instanzen
laufen können.

## Entscheidung

Wir verwenden PostgreSQL 16 als eigenen Container. Ist `DATABASE_URL` nicht
gesetzt, speichert die App im Arbeitsspeicher, zum Beispiel in den Tests.

## Verworfene Alternativen

- **SQLite:** Für die heutige Datenmenge würde es reichen und wäre einfacher.
  Die Datenbank ist aber eine lokale Datei. Mehrere Instanzen auf verschiedenen
  Rechnern können sie nicht sinnvoll gemeinsam nutzen.
- **Nur Arbeitsspeicher:** Die Daten gehen bei jedem Neustart verloren.

## Konsequenzen

- Positiv: Mehrere Instanzen können dieselben Daten nutzen.
- Positiv: Die Daten bleiben im Docker-Volume erhalten.
- Negativ: Ein zusätzlicher Server muss betrieben und überwacht werden.
- Negativ: Die Tests laufen ohne PostgreSQL. Fehler in den SQL-Abfragen fallen
  dort nicht auf.
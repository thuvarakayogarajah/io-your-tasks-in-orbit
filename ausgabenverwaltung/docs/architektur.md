# Architektur

Die Übersicht folgt dem C4-Modell: zuerst das System in seiner Umgebung, danach
die Bausteine im Inneren.

## Ebene 1: Kontext

```mermaid
flowchart TB
    U([Benutzer])
    E([Entwicklung und Betrieb])
    S[Ausgabenverwaltung<br/>erfasst Ausgaben und<br/>wertet sie pro Monat aus]
    GH[GitHub<br/>Code und CI]
    R[Render<br/>Hosting]

    U -->|nutzt die API, HTTPS| S
    E -->|Pull Request| GH
    E -->|überwacht| S
    GH -->|Merge auf main| R
    R -->|baut und betreibt| S
```

## Ebene 2: Container

«Container» heisst im C4-Modell: ein Baustein, der für sich läuft. Hier ist jeder
davon auch ein Docker-Container. Das Diagramm zeigt die lokale Umgebung mit
Docker Compose.

```mermaid
flowchart LR
    U([Benutzer])
    B([Betrieb])

    subgraph S[Ausgabenverwaltung]
        W[Web-App<br/>Python, Flask, Gunicorn]
        D[(Datenbank<br/>PostgreSQL 16)]
        P[Prometheus<br/>Metriken und Alerts]
        G[Grafana<br/>Dashboard]
    end

    U -->|HTTP, Port 8000| W
    W -->|SQL, Port 5432| D
    P -->|liest /metrics alle 15 s| W
    G -->|PromQL, Port 9090| P
    B -->|HTTP, Port 3000| G
```

| Baustein | Aufgabe |
|---|---|
| Web-App | API, Prüfung der Eingaben, `/health`, `/ready` und `/metrics` |
| PostgreSQL | speichert die Ausgaben dauerhaft in einem Volume |
| Prometheus | sammelt Metriken und wertet die Alert-Regeln aus |
| Grafana | zeigt die Metriken im Dashboard |

## Umgebungen

Überall läuft die App aus demselben Dockerfile. Nur die Konfiguration
unterscheidet sich.

| Umgebung | Datenbank | Monitoring | Zweck |
|---|---|---|---|
| Docker Compose | PostgreSQL | ja | lokale Entwicklung |
| Render | keine, Arbeitsspeicher | nein | öffentliche Demo |
| Kubernetes (kind) | keine, Arbeitsspeicher | nein | 2 Replikate, Rolling Update |
| Terraform | keine, Arbeitsspeicher | nein | Infrastruktur als Code |

In Kubernetes hat ohne Datenbank jedes Replikat seine eigene Ausgabenliste.

## Entscheidungen

- [ADR 0001: PostgreSQL als Datenbank](adr/0001-postgresql.md)
- [ADR 0002: Render als Plattform](adr/0002-render.md)
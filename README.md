# Ausgabenverwaltung

[![CI](https://github.com/thuvarakayogarajah/io-your-tasks-in-orbit/actions/workflows/ci.yml/badge.svg)](https://github.com/thuvarakayogarajah/io-your-tasks-in-orbit/actions/workflows/ci.yml)

Eine kleine Web-API, mit der man persönliche Ausgaben erfasst und pro Monat
auswertet. Abschlussprojekt im Modul CDS212 DevOps an der FH Graubünden.

**Live:** https://devops-portfolio-fbg9.onrender.com (nach einer Pause dauert der
erste Aufruf bis zu einer Minute)

## Warum dieses Projekt

Die App ist bewusst einfach. Im Mittelpunkt steht der Weg vom Code bis zum
Betrieb: Tests, CI, Container, Deployment, Kubernetes, Terraform und Monitoring.

## Schnellstart

Voraussetzungen: Git und Docker mit Docker Compose. Die Ports 8000, 3000 und
9090 müssen frei sein.

```bash
git clone https://github.com/thuvarakayogarajah/io-your-tasks-in-orbit.git
cd io-your-tasks-in-orbit/ausgabenverwaltung
echo "GRAFANA_ADMIN_PASSWORD=bitte-aendern" > .env
docker compose up --build -d
curl http://localhost:8000/health
```

Erwartet: `{"status":"ok","version":"1.0.0-local"}`

| Was | URL |
|---|---|
| App | http://localhost:8000 |
| Prometheus | http://localhost:9090 |
| Grafana (Benutzer `admin`) | http://localhost:3000 |

Stoppen: `docker compose down`. Die Daten bleiben erhalten. Mit
`docker compose down -v` werden auch sie gelöscht.

## Aufbau

```mermaid
flowchart LR
    U([Benutzer]) -->|HTTP 8000| W[Flask-App<br/>Gunicorn]
    W --> D[(PostgreSQL 16)]
    P[Prometheus] -->|/metrics| W
    G[Grafana] --> P
```

Ohne `DATABASE_URL` speichert die App die Ausgaben nur im Arbeitsspeicher. So
läuft sie auf Render, in Kubernetes und mit Terraform.

## API

| Methode | Pfad | Zweck |
|---|---|---|
| GET | `/` | Startseite |
| GET | `/health` | Läuft der Prozess? |
| GET | `/ready` | Ist die App samt Datenbank bereit? |
| GET | `/metrics` | Metriken für Prometheus |
| GET | `/api/expenses` | Ausgaben auflisten, optional mit `?month=2026-12` |
| POST | `/api/expenses` | Ausgabe erfassen |
| GET | `/api/expenses/<id>` | Eine Ausgabe lesen |
| DELETE | `/api/expenses/<id>` | Ausgabe löschen |
| GET | `/api/expenses/summary?month=2026-12` | Summen pro Kategorie |

Beispiel:

```bash
curl -X POST http://localhost:8000/api/expenses \
  -H "Content-Type: application/json" \
  -d '{"amount":"12.50","category":"food","date":"2026-12-31"}'
```

Antwort: `{"amount":"12.50","category":"food","date":"2026-12-31","id":1}`

Kategorien: `food`, `housing`, `transport`, `leisure`, `other`. Ungültige
Eingaben beantwortet die API mit Status 400 und einer Fehlermeldung.

## Konfiguration

| Variable | Standard | Bedeutung |
|---|---|---|
| `DATABASE_URL` | leer | PostgreSQL-Verbindung, leer = Arbeitsspeicher |
| `APP_VERSION` | `0.0.0-dev` | Version in `/health` und `/metrics` |
| `LOG_LEVEL` | `INFO` | Log-Level |
| `GUNICORN_WORKERS` | `1` | Anzahl Gunicorn-Worker |
| `POSTGRES_PASSWORD` | `changeme` | nur Docker Compose, nur für lokale Nutzung |
| `GRAFANA_ADMIN_PASSWORD` | keiner | nur Docker Compose, muss gesetzt sein |

Zugangsdaten gehören in `.env`. Diese Datei wird nicht committet.

## Tests

Voraussetzung: Python 3.12 oder neuer. Im Ordner `ausgabenverwaltung/`:

```bash
python3 -m venv .venv
source .venv/bin/activate
make install
make lint
make cov
```

Die CI führt dieselben Prüfungen bei jedem Pull Request aus, baut danach das
Image und scannt es mit Trivy.

## Dokumentation

| Thema | Datei |
|---|---|
| Deployment und Rollback | [DEPLOYMENT.md](ausgabenverwaltung/DEPLOYMENT.md) |
| Monitoring, Alerts und Trivy | [MONITORING.md](ausgabenverwaltung/MONITORING.md) |
| Container | [CONTAINER.md](ausgabenverwaltung/docs/CONTAINER.md) |
| Kubernetes | [k8s/README.md](ausgabenverwaltung/k8s/README.md) |
| Terraform | [terraform/README.md](terraform/README.md) |
| Mitarbeit | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Entscheidung: PostgreSQL | [ADR 0001](ausgabenverwaltung/docs/adr/0001-postgresql.md) |
| Entscheidung: Render | [ADR 0002](ausgabenverwaltung/docs/adr/0002-render.md) |
| Architektur | [architektur.md](ausgabenverwaltung/docs/architektur.md) |

## Lizenz

[MIT](LICENSE)
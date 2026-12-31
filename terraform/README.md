# Ausgabenverwaltung mit Terraform

Terraform startet die App als Docker-Container auf dem eigenen Rechner. Ohne
Datenbank speichert sie die Ausgaben nur im Arbeitsspeicher.

## Voraussetzungen

- Docker läuft
- Terraform ≥ 1.5 ist installiert

## Starten

Alle Befehle aus dem Ordner `terraform/`:

```bash
docker build -t ausgabenverwaltung:local ../ausgabenverwaltung
terraform init
terraform plan
terraform apply
curl http://localhost:8081/health
```

Wieder entfernen: `terraform destroy`. Das lokale Image bleibt erhalten.

## Variablen

| Name | Standard | Bedeutung |
|---|---|---|
| `image` | `ausgabenverwaltung:local` | Image der App |
| `container_name` | `ausgabenverwaltung-tf` | Name des Containers |
| `app_version` | `1.0.0` | Version, die `/health` anzeigt |
| `log_level` | `INFO` | Log-Level der App |
| `internal_port` | `8000` | Port im Container |
| `external_port` | `8081` | Port auf dem Rechner (1025–65535) |

Beispiel: `terraform apply -var="external_port=9000"`

## State

Terraform merkt sich in `terraform.tfstate`, was es erstellt hat. Die Datei kann
Zugangsdaten enthalten und wird deshalb nicht committet.

## Nachweise

- [validate](evidence/validate.txt)
- [erstes apply](evidence/apply-1.txt) und [Antwort von `/health`](evidence/health.txt)
- [zweites apply ohne Änderungen](evidence/apply-2.txt) (Idempotenz)
- [destroy](evidence/destroy.txt)
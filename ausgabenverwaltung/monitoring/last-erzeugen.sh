#!/usr/bin/env bash
# Erzeugt künstliche HTTP-Last gegen den Expense Tracker, damit Prometheus
# etwas zu messen hat: viele erfolgreiche Requests plus ein paar absichtliche
# 4xx, damit sich die Panels für Request-Rate und Fehler bewegen.
#
# Aufruf (aus dem Ordner ausgabenverwaltung/):
#   ./monitoring/last-erzeugen.sh                          # 200 Durchläufe gegen localhost:8000
#   ./monitoring/last-erzeugen.sh http://localhost:8000    # eigene Basis-URL
#   ./monitoring/last-erzeugen.sh http://localhost:8000 500
#
# Vorzeitig abbrechen mit Ctrl+C.
set -euo pipefail

BASE_URL="${1:-http://localhost:8000}"
ITERATIONS="${2:-200}"
CATEGORIES=(food housing transport leisure other)

echo "Erzeuge Last gegen ${BASE_URL} mit ${ITERATIONS} Durchläufen ..."

for i in $(seq 1 "${ITERATIONS}"); do
  category="${CATEGORIES[$((i % ${#CATEGORIES[@]}))]}"

  # Normaler Verkehr: Liste, Zusammenfassung, Healthcheck, neue Ausgabe.
  curl -s -o /dev/null "${BASE_URL}/api/expenses"
  curl -s -o /dev/null "${BASE_URL}/api/expenses/summary?month=2026-12"
  curl -s -o /dev/null "${BASE_URL}/health"
  curl -s -o /dev/null -X POST \
    -H "Content-Type: application/json" \
    -d "{\"amount\": $((i % 90 + 10)).50, \"category\": \"${category}\", \"date\": \"2026-12-06\"}" \
    "${BASE_URL}/api/expenses"

  # Jeder 5. Durchlauf: nicht existierende Ausgabe -> 404 (Client-Fehler).
  if (( i % 5 == 0 )); then
    curl -s -o /dev/null "${BASE_URL}/api/expenses/999999"
  fi

  # Jeder 10. Durchlauf: ungültige Eingabe -> 400 (Client-Fehler).
  if (( i % 10 == 0 )); then
    curl -s -o /dev/null -X POST \
      -H "Content-Type: application/json" \
      -d '{"amount": -5, "category": "food", "date": "2026-12-06"}' \
      "${BASE_URL}/api/expenses"
  fi

  # Kurze Pause, damit sich die Last über die Zeit verteilt.
  sleep 0.1
done

echo "Fertig. Prometheus braucht ein bis zwei Scrape-Intervalle (~15–30 s), bis alles sichtbar ist."



# Monitoring

Prometheus scrapes the app's metrics from `/metrics` every 15 seconds.
Grafana displays them in the "Ausgabenverwaltung Overview" dashboard.

    App (web:8000/metrics)  <--  Prometheus (:9090)  <--  Grafana (:3000)

## Getting started

1. Set a password in `ausgabenverwaltung/.env`:
   `GRAFANA_ADMIN_PASSWORD=<your password>`
2. Start the stack from the `ausgabenverwaltung/` folder:

```bash
docker compose up --build -d
./monitoring/last-erzeugen.sh   # generates test load and test expenses
```

| What | URL |
|---|---|
| App metrics | http://localhost:8000/metrics |
| Prometheus targets | http://localhost:9090/targets |
| Alerts | http://localhost:9090/alerts |
| Grafana (user `admin`) | http://localhost:3000 |

The `ausgabenverwaltung` target must be **UP**.

## Metrics

| Metric | Meaning |
|---|---|
| `flask_http_request_total` | number of requests, by method and status |
| `flask_http_request_duration_seconds` | response time as a histogram, basis for p95 |
| `expenses_info` | running app version |
| `up` | 1 if Prometheus can reach the target, otherwise 0 |

## Reading the dashboard

| Panel | Meaning | Investigate when |
|---|---|---|
| Request-Rate | requests per second | it drops to 0 or rises sharply |
| Fehlerrate 5xx | share of requests that end in a server error | it is above 5% |
| p95-Latenz | 95% of requests are at least this fast | it is above 1 s |
| p95-Latenz pro Endpunkt | shows which endpoint is slow | one endpoint stands out |
| Version | running app version | it still shows the old version after a deployment |

If the error rate panel shows "No data", no 5xx error has occurred yet.

## Alerts

| Alert | Condition | Duration | Severity |
|---|---|---|---|
| ExpenseTrackerDown | target is unreachable | 1 min | critical |
| HighErrorRate | more than 5% 5xx responses | 5 min | warning |
| HighLatencyP95 | p95 above 1 s | 5 min | warning |

- **Why 5%?** Isolated errors should not trigger an alert, but a real problem
  should. At 0.1% the alert would fire constantly, at 50% far too late. 5% means
  that about 1 in 20 requests fails, which users notice.
- **Why 1 second?** Users clearly notice a delay from about 1 second. The app
  only runs simple database queries and should stay well below that. We use p95
  instead of the average because an average hides a few very slow requests.
- **Why wait 1 or 5 minutes?** A short interruption, such as a restart, should
  not alert anyone. For an outage, 1 minute (about 4 scrapes) is enough because
  nothing works at all. Error rate and latency fluctuate more, so we wait
  5 minutes.

4xx responses do not count as server errors because the client causes them.

## Runbook

### ExpenseTrackerDown

1. `docker compose ps`: is `web` running?
2. `docker compose logs --tail=50 web`: is there an error message?
3. Run `docker compose up -d web`, then check the target again.

### HighErrorRate

1. `docker compose logs --tail=100 web`: which endpoint returns 5xx?
2. `docker compose ps db`: is the database healthy?
3. Did the errors start after a deployment? If so, roll back as described in
   [DEPLOYMENT.md](DEPLOYMENT.md).

### HighLatencyP95

1. Find the slow endpoint in the "p95-Latenz pro Endpunkt" panel.
2. Compare it with the request rate: has the load increased?
3. `docker stats`: is CPU or memory at its limit?

## Security scan

CI scans the container image with Trivy on every pull request and on every push
to `main`.

- **Threshold:** The build fails on HIGH or CRITICAL vulnerabilities that have a fix.
- **Why ignore unfixed ones?** We cannot resolve them by updating, so they would
  block every merge. They still appear in the full report.
- **Report:** GitHub Actions run, artifact `trivy-report`.
- **If the scan fails:** Update the base image or the affected package, then
  rebuild. Do not lower the threshold.

## Known limitations

- **Only one Gunicorn worker:** Each worker keeps its own counters. With several
  workers, each scrape would reach a random one and the values would jump.
- **Low traffic:** With only 10 requests in 5 minutes, a single error is already
  10%. Requiring a minimum number of requests in the rule would improve this.
- **No notifications:** There is no Alertmanager. Alerts are only visible in the
  Prometheus UI.
- **Local only:** This setup monitors the Compose environment, not the app on
  Render.

## Evidence

- [Target is UP](docs/screenshots/week-09/target-up.png)
- [Dashboard under load](docs/screenshots/week-09/dashboard.png)
- [Trivy scan in CI](docs/screenshots/week-09/trivy-ci.png)
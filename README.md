# DevTrackr

DevTrackr is a React and FastAPI application for tracking learning goals, practice sessions, and progress.

For a complete fresh-EC2 deployment, credentials, login, and Jenkins auto-build
guide, see [setup.md](setup.md).

## Stack

- React 18, Vite, Tailwind CSS
- FastAPI, SQLAlchemy, PostgreSQL, Redis
- Docker Compose for the app, database, cache, monitoring, and CI/CD
- Prometheus, Grafana, Loki, Grafana Alloy, Node Exporter, and cAdvisor
- Jenkins pipeline for tests, image builds, and deployment

## Run locally

Requirements: Docker Engine/Desktop with the Docker Compose v2 plugin.

```bash
cp .env.example .env
```

Set strong random values for `POSTGRES_PASSWORD`, `JWT_SECRET`,
`GRAFANA_ADMIN_PASSWORD`, and `JENKINS_ADMIN_PASSWORD` in `.env`, then run:

```bash
docker compose up -d --build
docker compose ps
```

Open the app at [http://localhost](http://localhost), the backend API docs at
[http://localhost/docs](http://localhost/docs), and the health check at
[http://localhost/health](http://localhost/health). The EC2 deployment is at
[http://100.55.80.143](http://100.55.80.143).

The optional AI coaching integration needs an `OPENROUTER_API_KEY`. Leave it
blank to run the rest of the application without that integration.

## Monitoring and automation

On EC2, Compose publishes Grafana, Prometheus, and Jenkins on ports 3000, 9090,
and 8080. Allow these ports in the instance's AWS security group only from your
public IP (`your.ip.address/32`); do not allow `0.0.0.0/0`. Prometheus has no
login configured.

| Service | URL | Credentials |
|---|---|---|
| Grafana | [http://100.55.80.143:3000](http://100.55.80.143:3000) | `GRAFANA_ADMIN_USER` / `GRAFANA_ADMIN_PASSWORD` from `.env` |
| Prometheus | [http://100.55.80.143:9090](http://100.55.80.143:9090) | No login; restrict access by source IP |
| Jenkins | [http://100.55.80.143:8080](http://100.55.80.143:8080) | `JENKINS_ADMIN_ID` / `JENKINS_ADMIN_PASSWORD` from `.env` |
| Loki | Internal Compose service | Use the provisioned Loki data source in Grafana |

Keep Grafana and Jenkins passwords private in `/srv/devtracker/.env`. Do not
print password values into terminal transcripts, build logs, or Grafana.
To check only the configured admin usernames:

```bash
ssh -i ~/Downloads/Kanha.pem ubuntu@100.55.80.143 \
  "grep -E '^(GRAFANA_ADMIN_USER|JENKINS_ADMIN_ID)=' /srv/devtracker/.env"
```

Grafana provisions Prometheus and Loki data sources and the **DevTracker -
Simple Server Health** dashboard. It shows website/API, PostgreSQL, Redis,
Jenkins, host CPU/memory/disk, container usage, API traffic, alerts, and logs.
PostgreSQL/Redis exporters and blackbox probes feed Prometheus; Grafana Alloy
labels Docker logs by Compose service and stores them in Loki for seven days.
Login audit events show email and success/failure only. Passwords are never
logged.

The **DevTracker - Product Usage** dashboard shows registered-user totals,
successful login counts, unique accounts active in the last 24 hours, feature
views, authenticated API actions, and current skill inventory/create/update
events. It records account email and skill name for this operator-facing view,
but not passwords, AI prompts/replies, study notes, or uploaded files. The
active-user figure is not a real-time online-session count; activity history is
retained for seven days. Historical feature events start at deployment, while
existing skills are snapshotted when the backend starts.

Grafana's **Alerting → Alert rules** page shows service, database, Redis,
host-resource, and HTTP/TCP health alerts. Service-health rules evaluate every
10 seconds and route notifications to `knhapndt@gmail.com` through the Jenkins
`smtp` credential. The credential must contain a valid Gmail App Password;
if Grafana reports SMTP `535` authentication errors, update that Jenkins
credential and rerun the pipeline. Because Grafana runs on EC2, it cannot
notify you if EC2 or Grafana itself is offline.

Jenkins checks out the DevTracker repository configured in the Jenkins job
and starts on a GitHub push to `master` when the repository webhook is
configured, with a two-minute SCM polling fallback (see [setup.md](setup.md)).
It runs Trivy dependency/secret scans and backend tests, builds and scans the
backend and frontend images, and pushes
`kanhaiyatiwari/devtracker-backend` and
`kanhaiyatiwari/devtracker-frontend` with commit and `latest` tags. It then
refreshes deployment files without replacing `.env` or uploads, deploys both
images, and checks `/health`. Configure GitHub credentials in Jenkins as
`Github-cred` and the Docker Hub username/access token as
`docker-hub-credentials`. Configure SMTP
in Jenkins **Manage Jenkins → System → Extended E-mail Notification** using
`smtp.gmail.com:587`, TLS, and a Jenkins credential containing a Gmail app
password. After all deployment and health checks pass, the pipeline emails
`knhapndt@gmail.com` with the deployed site and build links. Grafana alert
email delivery uses the same Jenkins `smtp` credential during monitoring-stack
deployment.

The current pipeline deploys to the EC2 host running Jenkins at
`/srv/devtracker`; it does not discover arbitrary servers. For another server,
configure a target Jenkins agent or an SSH deployment credential and target
host. See [setup.md](setup.md) for the one-click workflow, storage locations,
and how each tool fits together.

The pipeline uses the `docker_build` and `docker_push` steps from the
`Shared` Jenkins Global Pipeline Library. Configure it under **Manage Jenkins
→ System → Global Pipeline Libraries**:

- Name: `Shared`
- Default version: `master`
- Retrieval method: Modern SCM → Git
- Project repository:
  `https://github.com/Kanhaiya-Tiwari/jenkins-shared-libraries.git`
- Credentials: none for a public repository; for a private repository, select
  a Jenkins credential that can read it.

The library repository must keep its reusable steps under `vars/`, including
`docker_build.groovy` and `docker_push.groovy`. The `run_tests.groovy` in that
repository is currently only a placeholder; this pipeline runs the project's
backend tests directly.

## Operations

```bash
docker compose ps
docker compose logs -f
docker compose logs -f backend
docker compose up -d --build backend frontend
docker compose down
```

`docker compose down` preserves named volumes. To delete all application,
monitoring, and Jenkins data as well, run `docker compose down -v`.

## Project layout

```text
backend/                         FastAPI app and tests
frontend/                        React app and production NGINX config
infra/monitoring/                Prometheus, Loki, Alloy, Grafana config
infra/jenkins/                   Jenkins image and secured configuration
compose.yaml                     Full local and EC2 Compose stack
Jenkinsfile                      CI/CD pipeline
setup.md                         EC2 setup and operations guide
```

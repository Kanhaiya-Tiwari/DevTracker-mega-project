@Library('Shared') _

pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
        timeout(time: 45, unit: 'MINUTES')
    }

    environment {
        COMPOSE_PROJECT_NAME = 'devtracker'
        COMPOSE_FILE = '/srv/devtracker/compose.yaml'
        COMPOSE_ENV_FILE = '/srv/devtracker/.env'
        DEPLOY_DIRECTORY = '/srv/devtracker'
        DOCKER_IMAGE_NAME = 'kanhaiyatiwari/devtracker-backend'
        DOCKER_FRONTEND_IMAGE_NAME = 'kanhaiyatiwari/devtracker-frontend'
        DOCKER_HUB_CREDENTIALS = 'Docker-Cred'
        GITHUB_CREDENTIALS = 'Github-cred'
        MONITORING_CONFIG_CHANGED = 'false'
    }

    stages {
        stage('Clean workspace and clone source') {
            steps {
                clean_ws()
                checkout([
                    $class: 'GitSCM',
                    branches: [[name: '*/master']],
                    userRemoteConfigs: [[
                        credentialsId: env.GITHUB_CREDENTIALS,
                        url: 'https://github.com/Kanhaiya-Tiwari/DevTracker-mega-project.git'
                    ]]
                ])
            }
        }

        stage('Dependency and secret scan') {
            steps {
                sh '''
                    set -eu
                    trivy fs \
                      --scanners vuln,misconfig,secret \
                      --severity HIGH,CRITICAL \
                      --exit-code 1 \
                      .
                '''
            }
        }

        stage('Backend tests') {
            steps {
                sh '''
                    set -eu
                    tar -C "$WORKSPACE/backend" -cf - requirements.txt app tests | \
                      docker run --rm -i \
                        --workdir /workspace \
                        python:3.12-slim \
                        sh -ec 'tar -xf - -C /workspace && pip install --quiet -r requirements.txt && pytest tests/ -q'
                '''
            }
        }

        stage('Build and scan images') {
            steps {
                script {
                    sh '''
                        set -eu
                        docker pull python:3.12-alpine
                        docker pull node:20-alpine
                        docker pull nginxinc/nginx-unprivileged:1.29-alpine
                    '''
                    env.DOCKER_IMAGE_TAG = sh(
                        script: 'git rev-parse --short=12 HEAD',
                        returnStdout: true
                    ).trim()
                    docker_build(
                        imageName: env.DOCKER_IMAGE_NAME,
                        imageTag: env.DOCKER_IMAGE_TAG,
                        dockerfile: 'backend/Dockerfile',
                        context: 'backend'
                    )
                    docker_build(
                        imageName: env.DOCKER_FRONTEND_IMAGE_NAME,
                        imageTag: env.DOCKER_IMAGE_TAG,
                        dockerfile: 'frontend/Dockerfile.prod',
                        context: 'frontend'
                    )
                }
                sh '''
                    set -eu
                    trivy image --severity HIGH,CRITICAL --exit-code 1 \
                      "$DOCKER_IMAGE_NAME:$DOCKER_IMAGE_TAG"
                    trivy image --severity HIGH,CRITICAL --exit-code 1 \
                      "$DOCKER_FRONTEND_IMAGE_NAME:$DOCKER_IMAGE_TAG"
                '''
            }
        }

        stage('Push images to Docker Hub') {
            steps {
                script {
                    [
                        env.DOCKER_IMAGE_NAME,
                        env.DOCKER_FRONTEND_IMAGE_NAME
                    ].each { imageName ->
                        try {
                            docker_push(
                                imageName: imageName,
                                imageTag: env.DOCKER_IMAGE_TAG,
                                credentials: env.DOCKER_HUB_CREDENTIALS
                            )
                        } finally {
                            sh 'docker logout >/dev/null 2>&1 || true'
                        }
                    }
                }
            }
        }

        stage('Preserve existing uploads') {
            steps {
                sh '''
                    set -eu
                    mkdir -p "$DEPLOY_DIRECTORY/uploads"
                    container_id="$(docker compose \
                      --project-directory "$DEPLOY_DIRECTORY" \
                      --env-file "$COMPOSE_ENV_FILE" \
                      -f "$COMPOSE_FILE" ps --all --quiet backend | sed -n '1p')"
                    if [ -n "$container_id" ]; then
                      upload_source="$(docker inspect \
                        --format '{{range .Mounts}}{{if eq .Destination "/app/uploads"}}{{.Source}}{{end}}{{end}}' \
                        "$container_id")"
                      if [ "$upload_source" != "$DEPLOY_DIRECTORY/uploads" ]; then
                        docker cp "$container_id:/app/uploads/." "$DEPLOY_DIRECTORY/uploads/"
                      fi
                    fi
                    docker run --rm --user 0:0 \
                      --volume "$DEPLOY_DIRECTORY/uploads:/uploads" \
                      --entrypoint sh "$DOCKER_IMAGE_NAME:$DOCKER_IMAGE_TAG" \
                      -ec 'chown -R appuser:appuser /uploads'
                '''
            }
        }

        stage('Clean and update deployment files') {
            steps {
                script {
                    env.MONITORING_CONFIG_CHANGED = sh(
                        script: '''
                            set -eu
                            for file in \
                              compose.yaml \
                              infra/monitoring/prometheus/prometheus.yml \
                              infra/monitoring/prometheus/blackbox.yml \
                              infra/monitoring/alloy/config.alloy \
                              infra/monitoring/grafana/provisioning/datasources/datasources.yml \
                              infra/monitoring/grafana/provisioning/dashboards/dashboards.yml \
                              infra/monitoring/grafana/provisioning/alerting/contact-points.yml \
                              infra/monitoring/grafana/provisioning/alerting/notification-policies.yml \
                              infra/monitoring/grafana/provisioning/alerting/rules.yml \
                              infra/monitoring/grafana/dashboards/devtracker.json \
                              infra/monitoring/grafana/dashboards/simple-server-health.json \
                              infra/monitoring/grafana/dashboards/devtracker-usage.json; do
                              if [ ! -f "$DEPLOY_DIRECTORY/$file" ]; then
                                echo true
                                exit 0
                              fi
                              if cmp -s "$WORKSPACE/$file" "$DEPLOY_DIRECTORY/$file"; then
                                continue
                              else
                                cmp_status=$?
                                if [ "$cmp_status" -eq 1 ]; then
                                  echo true
                                  exit 0
                                fi
                                exit "$cmp_status"
                              fi
                            done
                            echo false
                        ''',
                        returnStdout: true
                    ).trim()
                }
                sh '''
                    set -eu
                    rsync -a --delete \
                      --exclude='/.env' \
                      --exclude='/.env.*' \
                      --exclude='**/.env' \
                      --exclude='**/.env.*' \
                      --exclude='**/.pytest_cache/' \
                      --exclude='**/__pycache__/' \
                      --exclude='*.py[cod]' \
                      --exclude='/.git/' \
                      --exclude='**/node_modules/' \
                      --exclude='/uploads/' \
                      "$WORKSPACE/" "$DEPLOY_DIRECTORY/"
                '''
            }
        }

        stage('Deploy') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: "${DOCKER_HUB_CREDENTIALS}",
                    usernameVariable: 'DOCKERHUB_USER',
                    passwordVariable: 'DOCKERHUB_TOKEN'
                )]) {
                    sh '''
                        set -eu
                        export DOCKER_CONFIG="$(mktemp -d)"
                        trap 'rm -f "$DOCKER_CONFIG/config.json"; rmdir "$DOCKER_CONFIG"' EXIT

                        printf '%s' "$DOCKERHUB_TOKEN" | \
                          docker --config "$DOCKER_CONFIG" login \
                            --username "$DOCKERHUB_USER" --password-stdin

                        export DOCKERHUB_NAMESPACE=kanhaiyatiwari
                        export IMAGE_TAG=latest
                        docker --config "$DOCKER_CONFIG" compose \
                          --project-directory "$DEPLOY_DIRECTORY" \
                          --env-file "$COMPOSE_ENV_FILE" \
                          -f "$COMPOSE_FILE" pull backend frontend
                        docker --config "$DOCKER_CONFIG" compose \
                          --project-directory "$DEPLOY_DIRECTORY" \
                          --env-file "$COMPOSE_ENV_FILE" \
                          -f "$COMPOSE_FILE" up -d --no-deps --no-build backend frontend
                    '''
                }
            }
        }

        stage('Apply monitoring stack') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'smtp',
                    usernameVariable: 'GF_SMTP_USER',
                    passwordVariable: 'GF_SMTP_PASSWORD'
                )]) {
                    sh '''
                        set -eu
                        set +x
                        export GF_SMTP_ENABLED=true
                        export GF_SMTP_FROM_ADDRESS="$GF_SMTP_USER"
                        if [ "$MONITORING_CONFIG_CHANGED" = "true" ]; then
                          docker compose \
                            --project-directory "$DEPLOY_DIRECTORY" \
                            --env-file "$COMPOSE_ENV_FILE" \
                            -f "$COMPOSE_FILE" up -d --no-deps --no-build --force-recreate \
                            postgres-exporter redis-exporter blackbox-exporter \
                            docker-socket-proxy node-exporter cadvisor loki \
                            prometheus alloy grafana
                        else
                          docker compose \
                            --project-directory "$DEPLOY_DIRECTORY" \
                            --env-file "$COMPOSE_ENV_FILE" \
                            -f "$COMPOSE_FILE" up -d --no-deps --no-build \
                            postgres-exporter redis-exporter blackbox-exporter \
                            docker-socket-proxy node-exporter cadvisor loki \
                            prometheus alloy grafana
                        fi
                    '''
                }
            }
        }

        stage('Verify deployment') {
            steps {
                sh '''
                    set -eu
                    for attempt in $(seq 1 30); do
                      if docker run --rm \
                        --network "${COMPOSE_PROJECT_NAME}_default" \
                        --entrypoint sh nginxinc/nginx-unprivileged:1.29-alpine \
                        -ec 'wget -q --spider http://frontend:8080/health' \
                        >/dev/null 2>&1; then
                        echo "DevTrackr frontend/backend health check passed"
                        exit 0
                      fi
                      sleep 2
                    done
                    echo "DevTracker health check failed; collecting deployment diagnostics" >&2
                    docker compose \
                      --project-directory "$DEPLOY_DIRECTORY" \
                      --env-file "$COMPOSE_ENV_FILE" \
                      -f "$COMPOSE_FILE" ps -a || true
                    docker compose \
                      --project-directory "$DEPLOY_DIRECTORY" \
                      --env-file "$COMPOSE_ENV_FILE" \
                      -f "$COMPOSE_FILE" logs --no-color --tail=150 backend postgres frontend || true
                    echo "DevTracker health check failed after deployment" >&2
                    exit 1
                '''
            }
        }

        stage('Verify monitoring') {
            steps {
                sh '''
                    set -eu
                    for attempt in $(seq 1 30); do
                      if docker run --rm \
                        --network "${COMPOSE_PROJECT_NAME}_default" \
                        --entrypoint sh nginxinc/nginx-unprivileged:1.29-alpine \
                        -ec '
                          for endpoint in \
                            http://prometheus:9090/-/ready \
                            http://grafana:3000/api/health \
                            http://loki:3100/ready \
                            http://alloy:12345/metrics \
                            http://node-exporter:9100/metrics \
                            http://cadvisor:8080/metrics \
                            http://postgres-exporter:9187/metrics \
                            http://redis-exporter:9121/metrics \
                            http://blackbox-exporter:9115/metrics; do
                            wget -q --spider "$endpoint" || exit 1
                          done
                        ' >/dev/null 2>&1; then
                        echo "Grafana, Prometheus, Loki, Alloy, and exporters are responding"
                        exit 0
                      fi
                      sleep 2
                    done
                    echo "Monitoring stack health check failed" >&2
                    docker compose \
                      --project-directory "$DEPLOY_DIRECTORY" \
                      --env-file "$COMPOSE_ENV_FILE" \
                      -f "$COMPOSE_FILE" ps -a >&2
                    docker compose \
                      --project-directory "$DEPLOY_DIRECTORY" \
                      --env-file "$COMPOSE_ENV_FILE" \
                      -f "$COMPOSE_FILE" logs --no-color --tail=100 \
                      prometheus grafana loki alloy node-exporter cadvisor \
                      postgres-exporter \
                      redis-exporter blackbox-exporter docker-socket-proxy >&2 || true
                    exit 1
                '''
            }
        }
    }

    post {
        success {
            script {
                emailext(
                    to: 'knhapndt@gmail.com',
                    from: 'knhapndt@gmail.com',
                    replyTo: 'knhapndt@gmail.com',
                    mimeType: 'text/plain',
                    subject: "DevTrackr deployed successfully: ${env.JOB_NAME} #${env.BUILD_NUMBER}",
                    body: "DevTrackr was deployed successfully.\n\nWebsite: http://100.55.80.143/\nJenkins build: ${env.BUILD_URL}"
                )
            }
        }
        failure {
            script {
                if (env.SMTP_NOTIFICATIONS_ENABLED == 'true') {
                    emailext(
                        to: 'knhapndt@gmail.com',
                        subject: "FAILED: ${env.JOB_NAME} #${env.BUILD_NUMBER}",
                        body: "DevTracker deploy failed. Check the Jenkins build log:\n${env.BUILD_URL}"
                    )
                }
            }
        }
    }
}

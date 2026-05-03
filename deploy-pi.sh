#!/usr/bin/env bash
#
# Deploy ARM64 image + compose to a Raspberry Pi (expect/rsync).
#
# Image transfer uses: docker save IMAGE | ssh … docker load
# (no giant libris-pi.tar on your Mac or Pi home — avoids disk-full scp failures).
# Pi user must be able to run docker load: add to docker group — sudo usermod -aG docker $USER
# (then re-login). Remote docker compose still uses sudo when needed for mkdir on library paths.
#
# Usage (from this repo’s libris/ directory):
#   ./deploy-pi.sh
#   PI_HOST=vadelma.local PI_USER=you PI_PASSWORD=… ./deploy-pi.sh
#
# HTTPS (default): nginx TLS + docker-compose.pi.https.yml → REMOTE_LIBRIS_DIR (~/libris-deploy).
#   Add cert.pem + key.pem under nginx/certs/ before deploy (see nginx/certs/README.txt).
#   Use https://<hostname>:8888/
#
# HTTP only:   USE_PI_HTTPS=0 ./deploy-pi.sh  →  Libris on port 8888, no TLS proxy.

set -euo pipefail

PI_HOST="${PI_HOST:-192.168.50.250}"
PI_USER="${PI_USER:-celssi}"
PI_PASSWORD="${PI_PASSWORD:-}"

BOOKS_DIR="${BOOKS_DIR:-/Users/laurimukkala/Dropbox/Lauri/Kirjat}"
REMOTE_BOOKS_DIR="${REMOTE_BOOKS_DIR:-/mnt/ssd/Kirjat}"

IMAGE_NAME="${IMAGE_NAME:-libris:pi}"
REMOTE_COMPOSE_PATH="${REMOTE_COMPOSE_PATH:-/home/${PI_USER}/docker-compose.libris.yml}"
# HTTPS deploy uses REMOTE_LIBRIS_DIR (compose + nginx/). Set USE_PI_HTTPS=0 to skip.
REMOTE_LIBRIS_DIR="${REMOTE_LIBRIS_DIR:-/home/${PI_USER}/libris-deploy}"

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

require_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Error: missing required command '$1'." >&2
    exit 1
  fi
}

expect_run() {
  local cmd="$1"
  EXPECT_CMD="${cmd}" PI_PASSWORD="${PI_PASSWORD}" expect <<'EOF'
set timeout -1
set cmd $env(EXPECT_CMD)
set pw $env(PI_PASSWORD)
spawn bash -lc $cmd
expect {
  -re "password:" { send "$pw\r"; exp_continue }
  eof
}
EOF
}

main() {
  require_cmd docker
  require_cmd expect
  require_cmd rsync
  require_cmd ssh
  require_cmd scp

  # Default HTTPS (1). Set USE_PI_HTTPS=0 for HTTP-only compose (port 8888).
  USE_PI_HTTPS="${USE_PI_HTTPS:-1}"

  if [[ "${USE_PI_HTTPS}" == "0" ]]; then
    COMPOSE_SOURCE_PATH="${PROJECT_ROOT}/docker-compose.pi.yml"
  else
    COMPOSE_SOURCE_PATH="${PROJECT_ROOT}/docker-compose.pi.https.yml"
  fi

  if [[ ! -f "${COMPOSE_SOURCE_PATH}" ]]; then
    echo "Error: missing compose file at '${COMPOSE_SOURCE_PATH}'." >&2
    exit 1
  fi
  if [[ "${USE_PI_HTTPS}" != "0" ]]; then
    if [[ ! -f "${PROJECT_ROOT}/nginx/https.conf" ]]; then
      echo "Error: missing '${PROJECT_ROOT}/nginx/https.conf' (HTTPS deploy)." >&2
      exit 1
    fi
    if [[ ! -f "${PROJECT_ROOT}/nginx/certs/cert.pem" || ! -f "${PROJECT_ROOT}/nginx/certs/key.pem" ]]; then
      echo "Warning: nginx/certs/cert.pem or key.pem not found — nginx will fail until they exist on the Pi." >&2
      echo "  Generate locally before deploy: ./scripts/generate-libris-certs.sh <hostname> [lan-ip]" >&2
    fi
  fi

  if [[ ! -d "${BOOKS_DIR}" ]]; then
    echo "Error: books directory not found at '${BOOKS_DIR}'." >&2
    exit 1
  fi

  if [[ -z "${PI_PASSWORD}" ]]; then
    if [[ ! -t 0 ]]; then
      echo "Error: set PI_PASSWORD in the environment, or run this script in a terminal so it can prompt (non-interactive stdin has no password)." >&2
      exit 1
    fi
    read -r -s -p "Raspberry Pi password for ${PI_USER}@${PI_HOST}: " PI_PASSWORD
    echo
  fi

  echo "==> Building ARM64 image: ${IMAGE_NAME}"
  docker buildx build --platform linux/arm64 -t "${IMAGE_NAME}" --load "${PROJECT_ROOT}"

  if [[ "${USE_PI_HTTPS}" != "0" ]]; then
    echo "==> Uploading compose + nginx to ${REMOTE_LIBRIS_DIR}"
    expect_run "ssh \"${PI_USER}@${PI_HOST}\" \"mkdir -p '${REMOTE_LIBRIS_DIR}'\""
    expect_run "scp \"${COMPOSE_SOURCE_PATH}\" \"${PI_USER}@${PI_HOST}:${REMOTE_LIBRIS_DIR}/docker-compose.yml\""
    expect_run "scp -r \"${PROJECT_ROOT}/nginx\" \"${PI_USER}@${PI_HOST}:${REMOTE_LIBRIS_DIR}/\""
  else
    echo "==> Uploading compose file"
    expect_run "scp \"${COMPOSE_SOURCE_PATH}\" \"${PI_USER}@${PI_HOST}:${REMOTE_COMPOSE_PATH}\""
  fi

  echo "==> Streaming image to Pi (docker save | ssh docker load — no huge .tar on disk)"
  expect_run "docker save \"${IMAGE_NAME}\" | ssh \"${PI_USER}@${PI_HOST}\" \"docker load\""

  echo "==> Creating dirs and restarting Libris on Pi"
  if [[ "${USE_PI_HTTPS}" != "0" ]]; then
    expect_run "ssh \"${PI_USER}@${PI_HOST}\" \"echo '${PI_PASSWORD}' | sudo -S mkdir -p '${REMOTE_BOOKS_DIR}' '/home/${PI_USER}/libris-data' '${REMOTE_LIBRIS_DIR}' && echo '${PI_PASSWORD}' | sudo -S chown -R ${PI_USER}:${PI_USER} '${REMOTE_BOOKS_DIR}' '/home/${PI_USER}/libris-data' '${REMOTE_LIBRIS_DIR}' && ( echo '${PI_PASSWORD}' | sudo -S docker rm -f libris libris-nginx 2>/dev/null || true ) && echo '${PI_PASSWORD}' | sudo -S docker compose -f '${REMOTE_LIBRIS_DIR}/docker-compose.yml' up -d\""
  else
    expect_run "ssh \"${PI_USER}@${PI_HOST}\" \"echo '${PI_PASSWORD}' | sudo -S mkdir -p '${REMOTE_BOOKS_DIR}' '/home/${PI_USER}/libris-data' && echo '${PI_PASSWORD}' | sudo -S chown -R ${PI_USER}:${PI_USER} '${REMOTE_BOOKS_DIR}' '/home/${PI_USER}/libris-data' && echo '${PI_PASSWORD}' | sudo -S docker compose -f '${REMOTE_COMPOSE_PATH}' up -d\""
  fi

  echo "==> Syncing books to Pi (changed files only)"
  expect_run "rsync -az --delete --progress \"${BOOKS_DIR}/\" \"${PI_USER}@${PI_HOST}:${REMOTE_BOOKS_DIR}/\""

  echo "==> Verifying Libris is responding"
  if [[ "${USE_PI_HTTPS}" != "0" ]]; then
    expect_run "ssh \"${PI_USER}@${PI_HOST}\" \"curl -fsSk -o /dev/null -w '%{http_code}\n' https://127.0.0.1:8888/\""
  else
    expect_run "ssh \"${PI_USER}@${PI_HOST}\" \"curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8888\""
  fi

  echo "Deployment and book sync completed."
  if [[ "${USE_PI_HTTPS}" != "0" ]]; then
    echo "HTTPS (nginx): https://${PI_HOST}:8888/"
    echo "  On the Pi, run: docker ps  → expect libris-nginx on :8888. If only libris exposes :8888, TLS is not active (see README troubleshooting)."
  else
    echo "HTTP stack: open http://${PI_HOST}:8888/"
  fi
}

main "$@"

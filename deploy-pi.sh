#!/usr/bin/env bash
#
# Deploy ARM64 image + compose to a Raspberry Pi (expect/rsync).
#
# HTTP (default): publishes Libris on port 8888.
# HTTPS / PWA on LAN:   USE_PI_HTTPS=1 ./deploy-pi.sh
#   Pushes docker-compose.pi.https.yml + Caddyfile to REMOTE_LIBRIS_DIR and binds Caddy on 80/443.

set -euo pipefail

PI_HOST="${PI_HOST:-192.168.50.250}"
PI_USER="${PI_USER:-celssi}"
PI_PASSWORD="${PI_PASSWORD:-}"

BOOKS_DIR="${BOOKS_DIR:-/Users/laurimukkala/Dropbox/Lauri/Kirjat}"
REMOTE_BOOKS_DIR="${REMOTE_BOOKS_DIR:-/mnt/ssd/Kirjat}"

IMAGE_NAME="${IMAGE_NAME:-libris:pi}"
IMAGE_TAR_LOCAL="${IMAGE_TAR_LOCAL:-/tmp/libris-pi.tar}"
IMAGE_TAR_REMOTE="${IMAGE_TAR_REMOTE:-/home/${PI_USER}/libris-pi.tar}"
REMOTE_COMPOSE_PATH="${REMOTE_COMPOSE_PATH:-/home/${PI_USER}/docker-compose.libris.yml}"
# When USE_PI_HTTPS is set, compose + Caddyfile are uploaded to REMOTE_LIBRIS_DIR (HTTPS / PWA on LAN).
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

  USE_PI_HTTPS="${USE_PI_HTTPS:-}"
  if [[ -n "${USE_PI_HTTPS}" ]]; then
    COMPOSE_SOURCE_PATH="${PROJECT_ROOT}/docker-compose.pi.https.yml"
    CADDYFILE_SOURCE_PATH="${PROJECT_ROOT}/Caddyfile"
  else
    COMPOSE_SOURCE_PATH="${PROJECT_ROOT}/docker-compose.pi.yml"
  fi

  if [[ ! -f "${COMPOSE_SOURCE_PATH}" ]]; then
    echo "Error: missing compose file at '${COMPOSE_SOURCE_PATH}'." >&2
    exit 1
  fi
  if [[ -n "${USE_PI_HTTPS}" && ! -f "${CADDYFILE_SOURCE_PATH}" ]]; then
    echo "Error: missing Caddyfile at '${CADDYFILE_SOURCE_PATH}' (required for USE_PI_HTTPS)." >&2
    exit 1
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

  echo "==> Saving image archive: ${IMAGE_TAR_LOCAL}"
  docker save -o "${IMAGE_TAR_LOCAL}" "${IMAGE_NAME}"

  if [[ -n "${USE_PI_HTTPS}" ]]; then
    echo "==> Uploading compose + Caddyfile to ${REMOTE_LIBRIS_DIR} (HTTPS stack)"
    expect_run "ssh \"${PI_USER}@${PI_HOST}\" \"mkdir -p '${REMOTE_LIBRIS_DIR}'\""
    expect_run "scp \"${COMPOSE_SOURCE_PATH}\" \"${PI_USER}@${PI_HOST}:${REMOTE_LIBRIS_DIR}/docker-compose.yml\""
    expect_run "scp \"${CADDYFILE_SOURCE_PATH}\" \"${PI_USER}@${PI_HOST}:${REMOTE_LIBRIS_DIR}/Caddyfile\""
  else
    echo "==> Uploading compose file"
    expect_run "scp \"${COMPOSE_SOURCE_PATH}\" \"${PI_USER}@${PI_HOST}:${REMOTE_COMPOSE_PATH}\""
  fi

  echo "==> Uploading image archive to Pi"
  expect_run "scp \"${IMAGE_TAR_LOCAL}\" \"${PI_USER}@${PI_HOST}:${IMAGE_TAR_REMOTE}\""

  echo "==> Deploying image and restarting Libris on Pi"
  if [[ -n "${USE_PI_HTTPS}" ]]; then
    expect_run "ssh \"${PI_USER}@${PI_HOST}\" \"echo '${PI_PASSWORD}' | sudo -S mkdir -p '${REMOTE_BOOKS_DIR}' '/home/${PI_USER}/libris-data' '${REMOTE_LIBRIS_DIR}' && echo '${PI_PASSWORD}' | sudo -S chown -R ${PI_USER}:${PI_USER} '${REMOTE_BOOKS_DIR}' '/home/${PI_USER}/libris-data' '${REMOTE_LIBRIS_DIR}' && echo '${PI_PASSWORD}' | sudo -S docker load -i '${IMAGE_TAR_REMOTE}' && echo '${PI_PASSWORD}' | sudo -S docker compose -f '${REMOTE_LIBRIS_DIR}/docker-compose.yml' up -d && rm -f '${IMAGE_TAR_REMOTE}'\""
  else
    expect_run "ssh \"${PI_USER}@${PI_HOST}\" \"echo '${PI_PASSWORD}' | sudo -S mkdir -p '${REMOTE_BOOKS_DIR}' '/home/${PI_USER}/libris-data' && echo '${PI_PASSWORD}' | sudo -S chown -R ${PI_USER}:${PI_USER} '${REMOTE_BOOKS_DIR}' '/home/${PI_USER}/libris-data' && echo '${PI_PASSWORD}' | sudo -S docker load -i '${IMAGE_TAR_REMOTE}' && echo '${PI_PASSWORD}' | sudo -S docker compose -f '${REMOTE_COMPOSE_PATH}' up -d && rm -f '${IMAGE_TAR_REMOTE}'\""
  fi

  echo "==> Syncing books to Pi (changed files only)"
  expect_run "rsync -az --delete --progress \"${BOOKS_DIR}/\" \"${PI_USER}@${PI_HOST}:${REMOTE_BOOKS_DIR}/\""

  echo "==> Verifying Libris is responding"
  if [[ -n "${USE_PI_HTTPS}" ]]; then
    expect_run "ssh \"${PI_USER}@${PI_HOST}\" \"curl -fsSk -o /dev/null -w '%{http_code}\n' https://127.0.0.1/\""
  else
    expect_run "ssh \"${PI_USER}@${PI_HOST}\" \"curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8888\""
  fi

  echo "Deployment and book sync completed."
}

main "$@"

#!/usr/bin/env bash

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

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_SOURCE_PATH="${PROJECT_ROOT}/docker-compose.pi.yml"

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

  if [[ ! -f "${COMPOSE_SOURCE_PATH}" ]]; then
    echo "Error: missing compose file at '${COMPOSE_SOURCE_PATH}'." >&2
    exit 1
  fi

  if [[ ! -d "${BOOKS_DIR}" ]]; then
    echo "Error: books directory not found at '${BOOKS_DIR}'." >&2
    exit 1
  fi

  if [[ -z "${PI_PASSWORD}" ]]; then
    read -r -s -p "Raspberry Pi password for ${PI_USER}@${PI_HOST}: " PI_PASSWORD
    echo
  fi

  echo "==> Building ARM64 image: ${IMAGE_NAME}"
  docker buildx build --platform linux/arm64 -t "${IMAGE_NAME}" --load "${PROJECT_ROOT}"

  echo "==> Saving image archive: ${IMAGE_TAR_LOCAL}"
  docker save -o "${IMAGE_TAR_LOCAL}" "${IMAGE_NAME}"

  echo "==> Uploading compose file"
  expect_run "scp \"${COMPOSE_SOURCE_PATH}\" \"${PI_USER}@${PI_HOST}:${REMOTE_COMPOSE_PATH}\""

  echo "==> Uploading image archive to Pi"
  expect_run "scp \"${IMAGE_TAR_LOCAL}\" \"${PI_USER}@${PI_HOST}:${IMAGE_TAR_REMOTE}\""

  echo "==> Deploying image and restarting Libris on Pi"
  expect_run "ssh \"${PI_USER}@${PI_HOST}\" \"echo '${PI_PASSWORD}' | sudo -S mkdir -p '${REMOTE_BOOKS_DIR}' '/home/${PI_USER}/libris-data' && echo '${PI_PASSWORD}' | sudo -S chown -R ${PI_USER}:${PI_USER} '${REMOTE_BOOKS_DIR}' '/home/${PI_USER}/libris-data' && echo '${PI_PASSWORD}' | sudo -S docker load -i '${IMAGE_TAR_REMOTE}' && echo '${PI_PASSWORD}' | sudo -S docker compose -f '${REMOTE_COMPOSE_PATH}' up -d && rm -f '${IMAGE_TAR_REMOTE}'\""

  echo "==> Syncing books to Pi (changed files only)"
  expect_run "rsync -az --delete --progress \"${BOOKS_DIR}/\" \"${PI_USER}@${PI_HOST}:${REMOTE_BOOKS_DIR}/\""

  echo "==> Verifying Libris is responding"
  expect_run "ssh \"${PI_USER}@${PI_HOST}\" \"curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8888\""

  echo "Deployment and book sync completed."
}

main "$@"

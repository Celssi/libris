#!/usr/bin/env bash

set -euo pipefail

PI_HOST="${PI_HOST:-192.168.50.250}"
PI_USER="${PI_USER:-celssi}"
PI_PASSWORD="${PI_PASSWORD:-}"

REMOTE_DB_DIR="${REMOTE_DB_DIR:-/home/${PI_USER}/libris-data}"
LOCAL_DB_DIR="${LOCAL_DB_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/data}"

require_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Error: missing required command '$1'." >&2
    exit 1
  fi
}

expect_copy() {
  local remote_file="$1"
  local local_file="$2"
  expect <<EOF
set timeout -1
spawn scp "${PI_USER}@${PI_HOST}:${remote_file}" "${local_file}"
expect {
  -re "password:" { send "${PI_PASSWORD}\r"; exp_continue }
  eof
}
EOF
}

main() {
  require_cmd expect
  require_cmd ssh
  require_cmd scp

  mkdir -p "${LOCAL_DB_DIR}"

  if [[ -z "${PI_PASSWORD}" ]]; then
    read -r -s -p "Raspberry Pi password for ${PI_USER}@${PI_HOST}: " PI_PASSWORD
    echo
  fi

  echo "==> Checking remote DB files in ${REMOTE_DB_DIR}"
  local remote_listing
  remote_listing="$(expect <<EOF
set timeout -1
spawn ssh ${PI_USER}@${PI_HOST} "ls -1 '${REMOTE_DB_DIR}'/library.db* 2>/dev/null || true"
expect {
  -re "password:" { send "${PI_PASSWORD}\r"; exp_continue }
  eof
}
EOF
)"

  if ! printf "%s" "${remote_listing}" | grep -q "library.db"; then
    echo "Error: no library.db found in ${REMOTE_DB_DIR} on ${PI_HOST}." >&2
    exit 1
  fi

  echo "==> Copying database files to ${LOCAL_DB_DIR}"
  expect_copy "${REMOTE_DB_DIR}/library.db" "${LOCAL_DB_DIR}/library.db"

  if printf "%s" "${remote_listing}" | grep -q "library.db-wal"; then
    expect_copy "${REMOTE_DB_DIR}/library.db-wal" "${LOCAL_DB_DIR}/library.db-wal"
  fi

  if printf "%s" "${remote_listing}" | grep -q "library.db-shm"; then
    expect_copy "${REMOTE_DB_DIR}/library.db-shm" "${LOCAL_DB_DIR}/library.db-shm"
  fi

  echo "Database backup completed."
}

main "$@"

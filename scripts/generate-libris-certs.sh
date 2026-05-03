#!/usr/bin/env bash
#
# Generate self-signed TLS files for nginx (docker-compose.pi.https.yml).
# Writes nginx/certs/cert.pem and nginx/certs/key.pem (gitignored).
#
# Usage:
#   ./scripts/generate-libris-certs.sh
#   ./scripts/generate-libris-certs.sh vadelma.local
#   ./scripts/generate-libris-certs.sh vadelma.local 192.168.50.250
#
# Requires: openssl (macOS / Raspberry Pi OS)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
OUT="${ROOT}/nginx/certs"

CN="${1:-${LIBRIS_TLS_CN:-vadelma.local}}"
shift || true

mkdir -p "${OUT}"

TMP="$(mktemp)"
trap 'rm -f "${TMP}"' EXIT

dns=1
ip=1
{
  echo '[req]'
  echo 'distinguished_name = req_distinguished_name'
  echo 'req_extensions = v3_req'
  echo 'prompt = no'
  echo ''
  echo '[req_distinguished_name]'
  echo "CN = ${CN}"
  echo ''
  echo '[v3_req]'
  echo 'subjectAltName = @alt_names'
  echo 'basicConstraints = CA:FALSE'
  echo 'keyUsage = digitalSignature, keyEncipherment'
  echo 'extendedKeyUsage = serverAuth'
  echo ''
  echo '[alt_names]'
  echo "DNS.${dns} = ${CN}"
  dns=$((dns + 1))
  echo "DNS.${dns} = localhost"
  dns=$((dns + 1))
  for extra in "$@"; do
    if [[ "$extra" =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ ]]; then
      echo "IP.${ip} = ${extra}"
      ip=$((ip + 1))
    else
      echo "DNS.${dns} = ${extra}"
      dns=$((dns + 1))
    fi
  done
  echo "IP.${ip} = 127.0.0.1"
} >"${TMP}"

openssl req -new -x509 -nodes -days 825 -newkey rsa:2048 \
  -keyout "${OUT}/key.pem" \
  -out "${OUT}/cert.pem" \
  -config "${TMP}" \
  -extensions v3_req

chmod 600 "${OUT}/key.pem"
chmod 644 "${OUT}/cert.pem"

echo "Wrote ${OUT}/cert.pem and ${OUT}/key.pem (CN=${CN})."

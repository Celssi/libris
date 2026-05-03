TLS files nginx expects (same names):

  cert.pem   — certificate
  key.pem    — private key

Paths are gitignored (*.pem). Without them, nginx will not start.

Valid PEM files must start with a line like:
  -----BEGIN CERTIFICATE-----   (cert.pem)
  -----BEGIN PRIVATE KEY-----   (key.pem)
Check:  openssl x509 -in cert.pem -noout -subject

Automated (recommended — OpenSSL with SANs for hostname + optional LAN IP):

  From repo root:

    ./scripts/generate-libris-certs.sh
    ./scripts/generate-libris-certs.sh vadelma.local
    ./scripts/generate-libris-certs.sh vadelma.local 192.168.50.250

  First arg = primary hostname (default vadelma.local). More args = extra DNS names or IPv4
  addresses in the certificate. Always includes localhost and 127.0.0.1.

Manual OpenSSL (minimal, no extra SANs):

  openssl req -x509 -nodes -days 825 -newkey rsa:2048 \
    -keyout key.pem -out cert.pem \
    -subj "/CN=vadelma.local"

mkcert (green lock after `mkcert -install` on each device):

  mkcert -cert-file cert.pem -key-file key.pem vadelma.local 192.168.x.x

See also: https://dev.to/vishalraj82/using-https-in-docker-for-local-development-nc7

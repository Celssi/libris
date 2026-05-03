This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## HTTPS on the LAN (PWA / install app)

Browsers only enable **service workers** and full **PWA install** on a **secure origin** (`https://`, or `http://localhost`). Plain HTTP on your LAN is not enough unless you use **`https://`**.

**`docker-compose.pi.https.yml`** runs **nginx** on host port **8888** with TLS, proxying to Libris inside the Docker network. Generate **`cert.pem`** and **`key.pem`** with **`./scripts/generate-libris-certs.sh`** (or see **`nginx/certs/README.txt`**). Port **80** is not used (often already taken on a Pi).

Manual:

```bash
cd /path/with/docker-compose.pi.https.yml-and-nginx-folder
sudo docker compose -f docker-compose.pi.https.yml up -d
```

Open **`https://your-pi:8888/`**. PWA install needs this **`https://`** origin.

### Certificates and browser trust

- **mkcert** ([typical Docker + nginx flow](https://dev.to/vishalraj82/using-https-in-docker-for-local-development-nc7)): generate **`cert.pem`** / **`key.pem`** for your hostname, run **`mkcert -install`** on each device that should see a green lock without prompts.
- **OpenSSL** self-signed: browsers warn until you trust or import the cert; fine for personal use if you accept the warning once per device.
- **Let’s Encrypt** with nginx: use a real DNS name and configure nginx with ACME-issued files — browsers trust those without extra steps (Pi must be reachable for HTTP-01, or use DNS-01).

Deploy script (**HTTPS by default**):

```bash
./deploy-pi.sh
```

This uploads **`docker-compose.pi.https.yml`** and the **`nginx/`** directory to **`REMOTE_LIBRIS_DIR`** (default **`~/libris-deploy`** on the Pi). Ensure **`nginx/certs/cert.pem`** and **`key.pem`** exist before **`docker compose up`** (create on the Pi after first upload, or keep them locally — `*.pem` is gitignored — so **`scp -r`** includes them).

The image is pushed with **`docker save … | ssh … docker load`** (no multi‑GB **`libris-pi.tar`** on your Mac or Pi home — avoids **`scp` disk-full** errors). On the Pi, your SSH user must be able to run **`docker load`**, typically by joining the **docker** group: **`sudo usermod -aG docker $USER`** then log out and back in.

For **HTTP only** (port 8888, no TLS proxy): **`USE_PI_HTTPS=0 ./deploy-pi.sh`**.

### Troubleshooting `ERR_SSL_PROTOCOL_ERROR` / `packet length too long`

That means the browser (or `curl https`) spoke TLS to a port that answered with **plain HTTP** — usually **Libris alone** is bound to **8888**, not **nginx**.

After a correct HTTPS deploy, **`docker ps`** must include **`libris-nginx`** mapping **`8888`**. If you only see **`libris`** with **`0.0.0.0:8888`**, you are on the **HTTP-only** stack (`docker-compose.pi.yml`), not nginx TLS.

**Fix on the Pi:**

1. Put **`cert.pem`** and **`key.pem`** in **`~/libris-deploy/nginx/certs/`** (generate on your Mac: **`./scripts/generate-libris-certs.sh vadelma.local <LAN-IP>`** then redeploy, or create with OpenSSL on the Pi — see **`nginx/certs/README.txt`**).
2. If Docker says **`The container name "/libris" is already in use`**, an older HTTP-only stack still holds that name. Remove it, then bring the HTTPS stack up (future **`deploy-pi.sh`** runs do this automatically):

```bash
sudo docker rm -f libris libris-nginx
```

3. Stop any old compose that grabbed **8888**, then start the HTTPS stack from **`~/libris-deploy`**:

```bash
cd /home/celssi/libris-deploy
docker compose -f docker-compose.yml down
docker compose up -d
docker ps
```

You should see **`libris-nginx`** and **`libris`** (Libris should **not** publish **8888** to the host — only nginx should).

4. Open **`https://vadelma.local:8888/`** (not port 443 unless you added something else).

### Troubleshooting `ERR_CONNECTION_REFUSED` + nginx `no start line` / `Expecting: TRUSTED CERTIFICATE`

If **`docker logs libris-nginx`** shows **`cannot load certificate`** / **`PEM_read_bio_X509_AUX`**, **`cert.pem`** is not a valid PEM file (empty, wrong file, or text like **`README.txt`** saved as **`.pem`**). Nginx then exits; nothing listens on **8888** → **connection refused** even from **`127.0.0.1`**.

**Fix on the Pi** (regenerate, then restart nginx):

```bash
cd ~/libris-deploy/nginx/certs
openssl req -x509 -nodes -days 825 -newkey rsa:2048 \
  -keyout key.pem -out cert.pem \
  -subj "/CN=vadelma.local"
chmod 600 key.pem
head -1 cert.pem   # should be: -----BEGIN CERTIFICATE-----
cd ~/libris-deploy && docker compose restart nginx
```

Or on your Mac, from the **`libris`** repo: **`./scripts/generate-libris-certs.sh vadelma.local 192.168.50.250`**, then **`./deploy-pi.sh`** so **`scp`** copies real **`.pem`** files (not empty placeholders).

### Troubleshooting `permission denied` during `docker load` on the Pi

If streaming fails with connecting to the Docker socket, add your user to the **docker** group (see deploy section above) or run **`newgrp docker`** in the SSH session once.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

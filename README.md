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

For **HTTP only** (port 8888, no TLS proxy): **`USE_PI_HTTPS=0 ./deploy-pi.sh`**.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

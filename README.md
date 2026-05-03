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

Browsers only enable **service workers** and full **PWA install** on a **secure origin** (`https://`, or `http://localhost`). Plain `http://192.168.x.x:8888` is not enough.

Use **`docker-compose.pi.https.yml`** with **`Caddyfile`** in the same folder on the Pi: Caddy terminates TLS (`tls internal`) and proxies to Libris on port 8888 inside the Docker network. Published ports are **80** and **443** (Libris **8888** is not exposed on the host).

Manual:

```bash
cd /path/with/Caddyfile-and-compose
sudo docker compose -f docker-compose.pi.https.yml up -d
```

Use **`https://`** with your Pi hostname or IP (default port **443** — no `:8888` on the HTTPS URL). **`http://`** on port 80 redirects to HTTPS. **`http://…:8888/`** is optional plain HTTP to the app (see compose); PWA install needs **`https://`**.

The certificate is signed by Caddy’s built-in CA; the browser will warn until you proceed once, or you install the CA on devices that allow it (see [Caddy’s `local` / internal PKI](https://caddyserver.com/docs/caddyfile/directives/tls#internal) and the `caddy_data` volume).

Deploy script with HTTPS stack:

```bash
USE_PI_HTTPS=1 ./deploy-pi.sh
```

This uploads compose and `Caddyfile` to `REMOTE_LIBRIS_DIR` (default `~/libris-deploy` on the Pi).

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

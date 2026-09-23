<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

# Libris – agent rules

- English UI copy; keep tone clear and practical.
- Stack: Next.js 16 (App Router), React 19, Tailwind, Firebase Auth/Firestore, Cloud Storage.
- Vertex is unused. Cloud Run and Firestore in `europe-north1`. GCP project `celssi`.
- Only `lauri.mukkala.fi@gmail.com` may sign in.
- EPUB files live in `LIBRIS_BOOKS_BUCKET`. Catalog, progress, bookmarks, and reader settings live in Firestore collections `librisBooks`, `librisProgress`, `librisBookmarks`, `librisSettings`.
- Do not commit or push unless the user explicitly asks.
- Never commit secrets, `.env`, or credentials.
- After React/UI changes: run `npm run doctor`.

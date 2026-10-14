"use client";

import { copy } from "@/lib/copy";

export default function GlobalError() {
  return (
    <html lang="fi">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          background: "#f4efe7",
          color: "#14110e",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: 28 * 16,
            margin: "0 16px",
            padding: "32px 24px",
            textAlign: "center",
            background: "#fffdf9",
            border: "1px solid #e4d8c8",
            borderRadius: 16,
          }}
        >
          <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 600 }}>{copy.error.title}</h1>
          <p style={{ margin: "0 0 20px", fontSize: 14, lineHeight: 1.5, color: "#6a5c50" }}>
            {copy.error.lead}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              height: 40,
              padding: "0 16px",
              border: 0,
              borderRadius: 8,
              background: "#c4531d",
              color: "#fff",
              fontSize: 14,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            {copy.error.reload}
          </button>
        </main>
      </body>
    </html>
  );
}

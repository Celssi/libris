import path from "node:path";

export const DEFAULT_LIBRARY_DIR =
  process.env.DEFAULT_LIBRARY_DIR ??
  "/Users/laurimukkala/Koodit/kirjasto/downloads";

export const APP_DATA_DIR =
  process.env.APP_DATA_DIR ?? path.join(process.cwd(), "data");

export const DB_PATH = path.join(APP_DATA_DIR, "library.db");

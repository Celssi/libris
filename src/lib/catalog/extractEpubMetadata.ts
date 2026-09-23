import path from "node:path";
import { XMLParser } from "fast-xml-parser";
import unzipper from "unzipper";
import { parseFilenameFallback } from "@/lib/catalog/filenameFallback";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  removeNSPrefix: true,
  trimValues: true,
});

type ExtractedMetadata = {
  title: string;
  author: string;
  language: string | null;
  identifier: string | null;
  seriesName: string | null;
  seriesIndex: string | null;
  folderName: string | null;
};

function asArray<T>(value: T | T[] | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function asString(value: unknown): string | null {
  if (typeof value === "string") {
    const cleaned = value.trim();
    return cleaned.length > 0 ? cleaned : null;
  }

  if (typeof value === "object" && value && "#text" in value) {
    const text = (value as { "#text": string })["#text"];
    return text?.trim() || null;
  }

  return null;
}

async function readZipEntry(epubPath: string, entryPath: string) {
  const archive = await unzipper.Open.file(epubPath);
  const normalizedEntry = entryPath.replace(/\\/g, "/");
  const entry = archive.files.find((file) => file.path === normalizedEntry);
  if (!entry) {
    throw new Error(`Missing EPUB entry: ${entryPath}`);
  }

  const buffer = await entry.buffer();
  return buffer.toString("utf8");
}

function parseContainerPath(containerXml: string) {
  const parsed = xmlParser.parse(containerXml) as {
    container?: {
      rootfiles?: { rootfile?: { "@_full-path"?: string } | Array<{ "@_full-path"?: string }> };
    };
  };
  const rootfiles = asArray(parsed.container?.rootfiles?.rootfile);
  const rootFilePath = rootfiles.find((item) => item?.["@_full-path"])?.["@_full-path"];
  if (!rootFilePath) {
    throw new Error("EPUB container does not include OPF rootfile path");
  }
  return rootFilePath;
}

export async function extractEpubMetadata(
  epubPath: string,
  displayPath = epubPath,
): Promise<ExtractedMetadata> {
  const fallback = parseFilenameFallback(displayPath);

  try {
    const containerXml = await readZipEntry(epubPath, "META-INF/container.xml");
    const opfPath = parseContainerPath(containerXml);
    const opfXml = await readZipEntry(epubPath, opfPath);

    const parsed = xmlParser.parse(opfXml) as {
      package?: {
        metadata?: {
          title?: unknown;
          creator?: unknown;
          language?: unknown;
          identifier?: unknown;
          meta?:
            | Array<{ "@_property"?: string; "#text"?: string }>
            | { "@_property"?: string; "#text"?: string };
        };
      };
    };

    const metadata = parsed.package?.metadata;
    const title = fallback.title || asString(metadata?.title) || "Untitled";
    const author = fallback.author || asString(metadata?.creator) || "Unknown Author";
    const language = asString(metadata?.language);
    const identifier = asString(metadata?.identifier);

    const metaEntries = asArray(metadata?.meta);
    const calibreSeries = metaEntries.find((entry) => entry?.["@_property"] === "calibre:series")?.[
      "#text"
    ];
    const calibreSeriesIndex = metaEntries.find(
      (entry) => entry?.["@_property"] === "calibre:series_index",
    )?.["#text"];

    return {
      title,
      author,
      language,
      identifier,
      seriesName: fallback.seriesName || calibreSeries?.trim() || null,
      seriesIndex: fallback.seriesIndex || calibreSeriesIndex?.trim() || null,
      folderName: fallback.folderName ?? path.basename(path.dirname(displayPath)),
    };
  } catch {
    return {
      title: fallback.title,
      author: fallback.author,
      language: null,
      identifier: null,
      seriesName: fallback.seriesName,
      seriesIndex: fallback.seriesIndex,
      folderName: fallback.folderName,
    };
  }
}

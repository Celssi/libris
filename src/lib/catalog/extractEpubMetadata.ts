import path from "node:path";
import unzipper from "unzipper";
import { asArray, asString, parseContainerPath, xmlParser } from "@/lib/catalog/epubXml";
import { parseFilenameFallback } from "@/lib/catalog/filenameFallback";

type ExtractedMetadata = {
  title: string;
  author: string;
  language: string | null;
  identifier: string | null;
  seriesName: string | null;
  seriesIndex: string | null;
  folderName: string | null;
};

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

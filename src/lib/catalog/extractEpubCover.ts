import path from "node:path";
import { XMLParser } from "fast-xml-parser";
import unzipper from "unzipper";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  removeNSPrefix: true,
  trimValues: true,
});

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

function parseContainerPath(containerXml: string) {
  const parsed = xmlParser.parse(containerXml) as {
    container?: {
      rootfiles?: {
        rootfile?: { "@_full-path"?: string } | Array<{ "@_full-path"?: string }>;
      };
    };
  };
  const rootfiles = asArray(parsed.container?.rootfiles?.rootfile);
  const rootFilePath = rootfiles.find((item) => item?.["@_full-path"])?.["@_full-path"];
  if (!rootFilePath) {
    throw new Error("EPUB container does not include OPF rootfile path");
  }
  return rootFilePath;
}

function inferImageContentType(filePath: string) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  if (ext === ".avif") return "image/avif";
  if (ext === ".svg") return "image/svg+xml";
  return "application/octet-stream";
}

function isImagePath(filePath: string) {
  return /\.(avif|gif|jpe?g|png|svg|webp)$/i.test(filePath);
}

function resolveZipPath(basePath: string, relativePath: string) {
  const cleanRelativePath = relativePath.split("#")[0]?.split("?")[0] ?? relativePath;
  let decoded = cleanRelativePath;
  try {
    decoded = decodeURIComponent(cleanRelativePath);
  } catch {
    // Keep original path if malformed percent-encoding.
  }
  const joined = path.posix.normalize(path.posix.join(path.posix.dirname(basePath), decoded));
  if (joined.startsWith("../")) return null;
  return joined.replace(/^\/+/, "");
}

type ParsedOpf = {
  package?: {
    metadata?: {
      meta?:
        | Array<{
            "@_name"?: string;
            "@_content"?: string;
            "@_property"?: string;
            "#text"?: string;
          }>
        | { "@_name"?: string; "@_content"?: string; "@_property"?: string; "#text"?: string };
    };
    manifest?: {
      item?:
        | Array<{
            "@_id"?: string;
            "@_href"?: string;
            "@_media-type"?: string;
            "@_properties"?: string;
          }>
        | { "@_id"?: string; "@_href"?: string; "@_media-type"?: string; "@_properties"?: string };
    };
    guide?: {
      reference?:
        | Array<{ "@_type"?: string; "@_href"?: string }>
        | { "@_type"?: string; "@_href"?: string };
    };
  };
};

export async function extractEpubCover(epubPath: string): Promise<{
  buffer: Buffer;
  contentType: string;
} | null> {
  try {
    return await readEpubCover(epubPath);
  } catch {
    return null;
  }
}

async function readEpubCover(epubPath: string): Promise<{
  buffer: Buffer;
  contentType: string;
} | null> {
  const archive = await unzipper.Open.file(epubPath);
  const readEntry = async (entryPath: string) => {
    const normalized = entryPath.replace(/\\/g, "/");
    const entry =
      archive.files.find((file) => file.path === normalized) ??
      archive.files.find((file) => file.path.toLowerCase() === normalized.toLowerCase());
    if (!entry) return null;
    return entry.buffer();
  };

  const containerBuffer = await readEntry("META-INF/container.xml");
  if (!containerBuffer) return null;

  const opfPath = parseContainerPath(containerBuffer.toString("utf8"));
  const opfBuffer = await readEntry(opfPath);
  if (!opfBuffer) return null;

  const parsed = xmlParser.parse(opfBuffer.toString("utf8")) as ParsedOpf;
  const metaEntries = asArray(parsed.package?.metadata?.meta);
  const manifestItems = asArray(parsed.package?.manifest?.item);
  const guideReferences = asArray(parsed.package?.guide?.reference);

  const coverId = metaEntries.find((entry) => entry?.["@_name"] === "cover")?.["@_content"];
  const coverMetaPath = asString(coverId);
  const byCoverId = manifestItems.find((item) => item?.["@_id"] === coverId);
  const byCoverHref = coverMetaPath
    ? manifestItems.find((item) => {
        const itemHref = asString(item?.["@_href"]);
        if (!itemHref) return false;
        const resolvedItem = resolveZipPath(opfPath, itemHref);
        const resolvedMeta = resolveZipPath(opfPath, coverMetaPath);
        return Boolean(resolvedItem && resolvedMeta && resolvedItem === resolvedMeta);
      })
    : undefined;
  const byProperty = manifestItems.find((item) =>
    item?.["@_properties"]?.split(/\s+/).includes("cover-image"),
  );
  const byName = manifestItems.find((item) => {
    const href = item?.["@_href"]?.toLowerCase() ?? "";
    const mediaType = item?.["@_media-type"]?.toLowerCase() ?? "";
    return href.includes("cover") && mediaType.startsWith("image/");
  });
  const guideCoverHref = guideReferences.find((reference) =>
    reference?.["@_type"]?.toLowerCase().includes("cover"),
  )?.["@_href"];
  const byGuideHref = manifestItems.find((item) => {
    const itemHref = asString(item?.["@_href"]);
    if (!itemHref || !guideCoverHref) return false;
    const resolvedItem = resolveZipPath(opfPath, itemHref);
    const resolvedGuide = resolveZipPath(opfPath, guideCoverHref);
    return Boolean(resolvedItem && resolvedGuide && resolvedItem === resolvedGuide);
  });

  const imageCandidates = manifestItems
    .reduce<Array<{ item: (typeof manifestItems)[number]; score: number }>>((acc, item) => {
      const mediaType = (item?.["@_media-type"] ?? "").toLowerCase();
      if (!mediaType.startsWith("image/")) return acc;

      const href = (item?.["@_href"] ?? "").toLowerCase();
      const id = (item?.["@_id"] ?? "").toLowerCase();
      let score = 0;

      if (href.includes("cover") || href.includes("jacket")) score += 120;
      if (href.includes("front")) score += 90;
      if (id.includes("cover")) score += 80;
      if (mediaType === "image/jpeg") score += 20;
      if (mediaType === "image/png") score += 15;
      if (href.endsWith(".jpg") || href.endsWith(".jpeg")) score += 10;
      if (href.endsWith(".png")) score += 8;

      acc.push({ item, score });
      return acc;
    }, [])
    .sort((a, b) => b.score - a.score);

  const coverItem =
    byProperty ?? byCoverId ?? byCoverHref ?? byName ?? byGuideHref ?? imageCandidates[0]?.item;
  const coverHref = asString(coverItem?.["@_href"]);
  let coverBuffer: Buffer | null = null;
  let contentType = coverItem?.["@_media-type"] || "application/octet-stream";

  if (coverHref) {
    const coverPath = resolveZipPath(opfPath, coverHref);
    if (coverPath) {
      coverBuffer = await readEntry(coverPath);
      contentType = coverItem?.["@_media-type"] || inferImageContentType(coverPath);
    }
  }

  if (!coverBuffer && guideCoverHref) {
    const guidePath = resolveZipPath(opfPath, guideCoverHref);
    if (guidePath && isImagePath(guidePath)) {
      coverBuffer = await readEntry(guidePath);
      contentType = inferImageContentType(guidePath);
    }
  }

  if (!coverBuffer) return null;

  return {
    buffer: coverBuffer,
    contentType,
  };
}

import { XMLParser } from "fast-xml-parser";

export const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  removeNSPrefix: true,
  trimValues: true,
});

export function asArray<T>(value: T | T[] | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export function asString(value: unknown): string | null {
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

export function parseContainerPath(containerXml: string) {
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

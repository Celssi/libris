export type KokoroDeviceHint = "wasm" | "webgpu";

export async function pickKokoroDevice(): Promise<KokoroDeviceHint> {
  if (typeof navigator === "undefined") return "wasm";
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu;
  if (!gpu) return "wasm";
  try {
    const adapter = await gpu.requestAdapter();
    if (adapter) return "webgpu";
  } catch {
    /* ignore */
  }
  return "wasm";
}

export function supportsWebSpeech(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

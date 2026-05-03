import type { KokoroTTS } from "kokoro-js";

import { pickKokoroDevice } from "@/lib/tts/capabilities";
const MODEL_ID = "onnx-community/Kokoro-82M-v1.0-ONNX";

let loadPromise: Promise<KokoroTTS> | null = null;

export type KokoroLoadProgress = { status: string; file?: string; progress?: number };

/**
 * Singleton loader for Kokoro in the browser (dynamic import to avoid SSR bundling issues).
 */
export function loadKokoroModel(onProgress?: (p: KokoroLoadProgress) => void): Promise<KokoroTTS> {
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    // ONNX Runtime defaults to "warning" and logs benign EP hints (e.g. shape ops on CPU).
    if (typeof window !== "undefined") {
      const { env } = await import("@huggingface/transformers");
      env.backends.onnx.logLevel = "error";
    }

    const { KokoroTTS } = await import("kokoro-js");
    const device = await pickKokoroDevice();
    const dtype = device === "webgpu" ? "fp32" : "q8";

    return KokoroTTS.from_pretrained(MODEL_ID, {
      dtype,
      device,
      progress_callback: (info: { status?: string; file?: string; progress?: number }) => {
        onProgress?.({
          status: info.status ?? "",
          file: info.file,
          progress: info.progress,
        });
      },
    });
  })();

  return loadPromise;
}

export function resetKokoroModelCacheForTests(): void {
  loadPromise = null;
}

export async function synthesizeToBlob(
  tts: KokoroTTS,
  text: string,
  opts: { voice: string; speed: number },
): Promise<Blob> {
  type GenOpts = NonNullable<Parameters<KokoroTTS["generate"]>[1]>;
  const raw = await tts.generate(text, {
    voice: opts.voice,
    speed: opts.speed,
  } as GenOpts);
  return raw.toBlob();
}

let currentKokoroAudio: HTMLAudioElement | null = null;

export function pauseKokoroPlayback(): void {
  currentKokoroAudio?.pause();
}

export function resumeKokoroPlayback(): void {
  void currentKokoroAudio?.play();
}

export function stopKokoroPlayback(): void {
  if (currentKokoroAudio) {
    currentKokoroAudio.pause();
    currentKokoroAudio.currentTime = 0;
    currentKokoroAudio = null;
  }
}

export async function playAudioBlob(blob: Blob, signal: AbortSignal): Promise<void> {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  currentKokoroAudio = audio;

  const cleanup = () => {
    URL.revokeObjectURL(url);
    audio.src = "";
    if (currentKokoroAudio === audio) {
      currentKokoroAudio = null;
    }
  };

  try {
    await new Promise<void>((resolve, reject) => {
      if (signal.aborted) {
        cleanup();
        reject(new DOMException("Aborted", "AbortError"));
        return;
      }

      const onAbort = () => {
        audio.pause();
        cleanup();
        reject(new DOMException("Aborted", "AbortError"));
      };
      signal.addEventListener("abort", onAbort, { once: true });

      audio.onended = () => {
        signal.removeEventListener("abort", onAbort);
        cleanup();
        resolve();
      };
      audio.onerror = () => {
        signal.removeEventListener("abort", onAbort);
        cleanup();
        reject(new Error("Audio playback failed"));
      };

      void audio.play().catch((e: unknown) => {
        signal.removeEventListener("abort", onAbort);
        cleanup();
        reject(e instanceof Error ? e : new Error(String(e)));
      });
    });
  } catch (e) {
    cleanup();
    throw e;
  }
}

import type { Rendition } from "epubjs";

import { extractNextSpeakableChunk } from "@/lib/tts/epub-extract";
import {
  loadKokoroModel,
  playAudioBlob,
  stopKokoroPlayback,
  synthesizeToBlob,
  type KokoroLoadProgress,
} from "@/lib/tts/kokoro-engine";
import { cancelWebSpeech, speakWebSpeech } from "@/lib/tts/web-speech";

export type TtsEngineMode = "kokoro" | "webspeech";

export type ReaderTtsSessionOptions = {
  rendition: Rendition;
  /** Starting CFI — typically current reading position */
  startCfi: string;
  engine: TtsEngineMode;
  /** Kokoro voice id (e.g. af_heart) */
  voice: string;
  speed: number;
  /** BCP 47 language for Web Speech fallback */
  speechLang?: string;
  onProgressCfi: (cfi: string) => void;
  onStatus?: (status: {
    phase: "loading" | "ready" | "synthesizing" | "playing" | "error";
    message?: string;
  }) => void;
  onLoadProgress?: (p: KokoroLoadProgress) => void;
  shouldContinue: () => boolean;
  signal: AbortSignal;
  /** Called when a new chunk begins playing, with range CFIs for visual highlighting */
  onHighlight?: (startCfi: string, endCfi: string) => void;
  /** Called between chunks when the user pauses (blocks until resumed or stopped) */
  waitWhilePaused?: () => Promise<void>;
};

function waitForRelocated(rendition: Rendition, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const cleanup = () => {
      rendition.off("relocated", onRelocated);
      signal.removeEventListener("abort", onAbort);
    };
    const onRelocated = () => {
      cleanup();
      resolve();
    };
    const onAbort = () => {
      cleanup();
      resolve();
    };
    if (signal.aborted) {
      resolve();
      return;
    }
    rendition.on("relocated", onRelocated);
    signal.addEventListener("abort", onAbort);
  });
}

async function playExtractedChunk(options: {
  text: string;
  engine: TtsEngineMode;
  kokoro: Awaited<ReturnType<typeof loadKokoroModel>> | null;
  voice: string;
  speed: number;
  speechLang: string;
  signal: AbortSignal;
  onStatus?: ReaderTtsSessionOptions["onStatus"];
}): Promise<void> {
  const { text, engine, kokoro, voice, speed, speechLang, signal, onStatus } = options;

  if (engine === "kokoro" && kokoro) {
    onStatus?.({ phase: "synthesizing" });
    const blob = await synthesizeToBlob(kokoro, text, { voice, speed });
    if (signal.aborted) return;
    onStatus?.({ phase: "playing" });
    await playAudioBlob(blob, signal);
  } else {
    onStatus?.({ phase: "playing" });
    await speakWebSpeech(text, {
      lang: speechLang,
      rate: speed,
    });
  }
}

/**
 * Run TTS from `startCfi`, advancing the EPUB position via `onProgressCfi` at each chunk boundary.
 */
export async function runReaderTtsSession(options: ReaderTtsSessionOptions): Promise<void> {
  const {
    rendition,
    engine,
    voice,
    speed,
    speechLang = "en-US",
    onProgressCfi,
    onStatus,
    onLoadProgress,
    onHighlight,
    shouldContinue,
    signal,
    waitWhilePaused,
  } = options;

  let cfi = options.startCfi;

  let kokoro: Awaited<ReturnType<typeof loadKokoroModel>> | null = null;

  if (engine === "kokoro") {
    onStatus?.({ phase: "loading", message: "Loading Kokoro model…" });
    try {
      kokoro = await loadKokoroModel(onLoadProgress);
      onStatus?.({ phase: "ready" });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to load Kokoro";
      onStatus?.({ phase: "error", message: msg });
      throw e;
    }
  }

  const maxChapterTurns = 500;
  let turns = 0;

  while (shouldContinue() && !signal.aborted) {
    await waitWhilePaused?.();

    if (++turns > maxChapterTurns) {
      onStatus?.({ phase: "error", message: "TTS stopped: too many page turns" });
      break;
    }

    const chunk = extractNextSpeakableChunk(rendition, cfi, { maxChars: 1200 });

    if (!chunk || !chunk.text.trim()) {
      try {
        await rendition.next();
      } catch {
        onStatus?.({ phase: "ready", message: "End of book" });
        break;
      }
      await waitForRelocated(rendition, signal);
      const loc = rendition.location?.start?.cfi;
      if (!loc) break;
      cfi = loc;
      onProgressCfi(cfi);
      continue;
    }

    if (signal.aborted) break;

    onHighlight?.(chunk.startCfi, chunk.endCfi);

    try {
      await playExtractedChunk({
        text: chunk.text,
        engine,
        kokoro,
        voice,
        speed,
        speechLang,
        signal,
        onStatus,
      });
    } catch (e) {
      if (signal.aborted || (e instanceof DOMException && e.name === "AbortError")) break;
      onStatus?.({
        phase: "error",
        message: e instanceof Error ? e.message : "Playback failed",
      });
      throw e;
    }

    if (signal.aborted) break;

    cfi = chunk.endCfi;
    onProgressCfi(cfi);
  }
}

export function cancelReaderTtsPlayback(): void {
  cancelWebSpeech();
  stopKokoroPlayback();
}

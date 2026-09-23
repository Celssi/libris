import type { Rendition } from "epubjs";

import { extractNextSpeakableChunk, type ExtractResult } from "@/lib/tts/epub-extract";
import {
  loadKokoroModel,
  playAudioBlob,
  stopKokoroPlayback,
  synthesizeToBlob,
  type KokoroLoadProgress,
} from "@/lib/tts/kokoro-engine";
import { copy } from "@/lib/copy";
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

async function advancePage(
  rendition: Rendition,
  signal: AbortSignal,
  onProgressCfi: (cfi: string) => void,
  onStatus?: ReaderTtsSessionOptions["onStatus"],
): Promise<string | null> {
  try {
    await rendition.next();
  } catch {
    onStatus?.({ phase: "ready", message: copy.tts.endOfBook });
    return null;
  }
  await waitForRelocated(rendition, signal);
  const loc = rendition.location?.start?.cfi;
  if (!loc) return null;
  onProgressCfi(loc);
  return loc;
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
    shouldContinue,
    signal,
    waitWhilePaused,
  } = options;

  const cfi = options.startCfi;

  let kokoro: Awaited<ReturnType<typeof loadKokoroModel>> | null = null;

  if (engine === "kokoro") {
    onStatus?.({ phase: "loading", message: copy.tts.loadingModel });
    try {
      kokoro = await loadKokoroModel(onLoadProgress);
      onStatus?.({ phase: "ready" });
    } catch (e) {
      const msg = e instanceof Error ? e.message : copy.tts.loadFailed;
      onStatus?.({ phase: "error", message: msg });
      throw e;
    }
  }

  if (engine === "kokoro" && kokoro) {
    await runKokoroPipelined({
      rendition,
      kokoro,
      voice,
      speed,
      startCfi: cfi,
      onProgressCfi,
      onStatus,
      shouldContinue,
      signal,
      waitWhilePaused,
    });
  } else {
    await runWebSpeechSequential({
      rendition,
      speechLang,
      speed,
      startCfi: cfi,
      onProgressCfi,
      onStatus,
      shouldContinue,
      signal,
      waitWhilePaused,
    });
  }
}

type Lookahead = { blobPromise: Promise<Blob>; chunk: ExtractResult };

async function runKokoroPipelined(options: {
  rendition: Rendition;
  kokoro: Awaited<ReturnType<typeof loadKokoroModel>>;
  voice: string;
  speed: number;
  startCfi: string;
  onProgressCfi: (cfi: string) => void;
  onStatus?: ReaderTtsSessionOptions["onStatus"];
  shouldContinue: () => boolean;
  signal: AbortSignal;
  waitWhilePaused?: () => Promise<void>;
}): Promise<void> {
  const {
    rendition,
    kokoro,
    voice,
    speed,
    onProgressCfi,
    onStatus,
    shouldContinue,
    signal,
    waitWhilePaused,
  } = options;

  let cfi = options.startCfi;
  let lookahead: Lookahead | null = null;
  const maxTurns = 500;
  let turns = 0;

  function startSynthesis(chunk: ExtractResult): Lookahead {
    return {
      blobPromise: synthesizeToBlob(kokoro, chunk.text, { voice, speed }),
      chunk,
    };
  }

  while (shouldContinue() && !signal.aborted) {
    if (++turns > maxTurns) {
      onStatus?.({ phase: "error", message: copy.tts.tooManyTurns });
      break;
    }
    await waitWhilePaused?.();

    let currentBlob: Blob;
    let currentChunk: ExtractResult;

    if (lookahead) {
      onStatus?.({ phase: "synthesizing" });
      try {
        currentBlob = await lookahead.blobPromise;
      } catch (e) {
        if (signal.aborted) break;
        throw e;
      }
      currentChunk = lookahead.chunk;
      lookahead = null;
    } else {
      const chunk = extractNextSpeakableChunk(rendition, cfi, { maxChars: 1200 });
      if (!chunk || !chunk.text.trim()) {
        const nextCfi = await advancePage(rendition, signal, onProgressCfi, onStatus);
        if (!nextCfi) break;
        cfi = nextCfi;
        continue;
      }
      onStatus?.({ phase: "synthesizing" });
      try {
        currentBlob = await synthesizeToBlob(kokoro, chunk.text, { voice, speed });
      } catch (e) {
        if (signal.aborted) break;
        throw e;
      }
      currentChunk = chunk;
    }

    if (signal.aborted) break;

    // Pre-synthesize the next chunk while current one plays
    const nextCfi = currentChunk.endCfi;
    const nextChunk = extractNextSpeakableChunk(rendition, nextCfi, { maxChars: 1200 });
    if (nextChunk?.text.trim()) {
      lookahead = startSynthesis(nextChunk);
    }

    onStatus?.({ phase: "playing" });
    try {
      await playAudioBlob(currentBlob, signal);
    } catch (e) {
      if (signal.aborted || (e instanceof DOMException && e.name === "AbortError")) break;
      onStatus?.({
        phase: "error",
        message: e instanceof Error ? e.message : copy.tts.playbackFailed,
      });
      throw e;
    }

    if (signal.aborted) break;

    cfi = currentChunk.endCfi;
    onProgressCfi(cfi);
  }
}

async function runWebSpeechSequential(options: {
  rendition: Rendition;
  speechLang: string;
  speed: number;
  startCfi: string;
  onProgressCfi: (cfi: string) => void;
  onStatus?: ReaderTtsSessionOptions["onStatus"];
  shouldContinue: () => boolean;
  signal: AbortSignal;
  waitWhilePaused?: () => Promise<void>;
}): Promise<void> {
  const {
    rendition,
    speechLang,
    speed,
    onProgressCfi,
    onStatus,
    shouldContinue,
    signal,
    waitWhilePaused,
  } = options;

  let cfi = options.startCfi;
  const maxTurns = 500;
  let turns = 0;

  while (shouldContinue() && !signal.aborted) {
    if (++turns > maxTurns) {
      onStatus?.({ phase: "error", message: copy.tts.tooManyTurns });
      break;
    }
    await waitWhilePaused?.();

    const chunk = extractNextSpeakableChunk(rendition, cfi, { maxChars: 1200 });
    if (!chunk || !chunk.text.trim()) {
      const nextCfi = await advancePage(rendition, signal, onProgressCfi, onStatus);
      if (!nextCfi) break;
      cfi = nextCfi;
      continue;
    }

    if (signal.aborted) break;

    onStatus?.({ phase: "playing" });
    try {
      await speakWebSpeech(chunk.text, { lang: speechLang, rate: speed });
    } catch (e) {
      if (signal.aborted || (e instanceof DOMException && e.name === "AbortError")) break;
      onStatus?.({
        phase: "error",
        message: e instanceof Error ? e.message : copy.tts.playbackFailed,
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

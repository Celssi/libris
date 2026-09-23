"use client";

import type { Rendition } from "epubjs";
import { Pause, Play, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cancelReaderTtsPlayback, runReaderTtsSession } from "@/lib/tts/reader-tts-session";
import { speechLangFromBookLanguage } from "@/lib/tts/speech-lang";
import { pauseKokoroPlayback, resumeKokoroPlayback } from "@/lib/tts/kokoro-engine";
import { copy } from "@/lib/copy";
import {
  defaultVoiceForLanguage,
  isKokoroVoiceId,
  KOKORO_VOICE_OPTIONS,
  type KokoroVoiceId,
} from "@/lib/tts/voice-map";

export type TtsPhase = "idle" | "loading" | "playing" | "paused" | "error";

export type ReaderTtsControlsProps = {
  bookLanguage: string | null;
  location: string | null;
  renditionRef: React.RefObject<Rendition | null>;
  applyProgressFromTts: (cfi: string) => void;
  stopRef: React.MutableRefObject<(() => void) | null>;
  onTtsActiveChange?: (active: boolean) => void;
  onStatusChange?: (phase: TtsPhase, statusLine: string | null) => void;
  children: (parts: {
    transport: ReactNode;
    renderSettings: (layout: "inline" | "stack") => ReactNode;
  }) => ReactNode;
};

export function ReaderTtsControls({
  bookLanguage,
  location,
  renditionRef,
  applyProgressFromTts,
  stopRef,
  onTtsActiveChange,
  onStatusChange,
  children,
}: ReaderTtsControlsProps) {
  const [voiceOverride, setVoiceOverride] = useState<KokoroVoiceId | null>(null);
  const [speed, setSpeed] = useState(1);
  const [phase, setPhase] = useState<TtsPhase>("idle");
  const statusLineRef = useRef<string | null>(null);

  const voice = voiceOverride ?? defaultVoiceForLanguage(bookLanguage);

  const shouldContinueRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const pausedRef = useRef(false);
  const pauseWaitResolveRef = useRef<(() => void) | null>(null);

  const speechLang = speechLangFromBookLanguage(bookLanguage);

  const updateStatus = useCallback(
    (nextPhase: TtsPhase, nextLine: string | null) => {
      setPhase(nextPhase);
      statusLineRef.current = nextLine;
      onStatusChange?.(nextPhase, nextLine);
    },
    [onStatusChange],
  );

  const resumeFromPause = useCallback(() => {
    const resolve = pauseWaitResolveRef.current;
    pauseWaitResolveRef.current = null;
    resolve?.();
  }, []);

  const stop = useCallback(() => {
    shouldContinueRef.current = false;
    abortRef.current?.abort();
    abortRef.current = null;
    cancelReaderTtsPlayback();
    pausedRef.current = false;
    resumeFromPause();
    updateStatus("idle", null);
    onTtsActiveChange?.(false);
  }, [onTtsActiveChange, resumeFromPause, updateStatus]);

  useEffect(() => {
    stopRef.current = stop;
    return () => {
      stopRef.current = null;
    };
  }, [stop, stopRef]);

  const waitWhilePaused = useCallback(async () => {
    if (!pausedRef.current || !shouldContinueRef.current) return;
    await new Promise<void>((resolve) => {
      pauseWaitResolveRef.current = resolve;
    });
  }, []);

  const togglePause = useCallback(() => {
    if (phase !== "playing" && phase !== "paused") return;
    if (phase === "playing") {
      pausedRef.current = true;
      pauseKokoroPlayback();
      updateStatus("paused", copy.reader.paused);
    } else {
      pausedRef.current = false;
      resumeKokoroPlayback();
      resumeFromPause();
      updateStatus("playing", null);
    }
  }, [phase, resumeFromPause, updateStatus]);

  const play = useCallback(async () => {
    const rendition = renditionRef.current;
    if (!rendition || !location) {
      updateStatus("error", copy.tts.needPage);
      return;
    }

    stop();
    shouldContinueRef.current = true;
    pausedRef.current = false;
    onTtsActiveChange?.(true);
    updateStatus("loading", null);

    const ac = new AbortController();
    abortRef.current = ac;

    const voiceId = isKokoroVoiceId(voice) ? voice : defaultVoiceForLanguage(bookLanguage);

    try {
      await runReaderTtsSession({
        rendition,
        startCfi: location,
        engine: "kokoro",
        voice: voiceId,
        speed,
        speechLang,
        signal: ac.signal,
        shouldContinue: () => shouldContinueRef.current,
        waitWhilePaused,
        onProgressCfi: (cfi) => {
          applyProgressFromTts(cfi);
        },
        onStatus: (s) => {
          if (s.phase === "loading") {
            updateStatus("loading", null);
          } else if (s.phase === "ready") {
            updateStatus("playing", s.message ?? null);
          } else if (s.phase === "synthesizing") {
            updateStatus("playing", copy.tts.synthesizing);
          } else if (s.phase === "playing") {
            updateStatus("playing", null);
          } else if (s.phase === "error") {
            updateStatus("error", s.message ?? "Error");
          }
        },
      });
      updateStatus("idle", null);
    } catch (e) {
      const aborted = ac.signal.aborted || (e instanceof DOMException && e.name === "AbortError");
      if (aborted) {
        updateStatus("idle", null);
      } else {
        updateStatus("error", e instanceof Error ? e.message : copy.tts.failed);
      }
    } finally {
      onTtsActiveChange?.(false);
      abortRef.current = null;
    }
  }, [
    applyProgressFromTts,
    bookLanguage,
    location,
    onTtsActiveChange,
    renditionRef,
    speechLang,
    speed,
    stop,
    updateStatus,
    voice,
    waitWhilePaused,
  ]);

  const busy = phase === "loading" || phase === "playing";
  const canPause = phase === "playing" || phase === "paused";
  const showSessionControls = phase !== "idle";

  const transportButtonClass =
    "h-8 w-8 rounded-full p-0 md:w-auto md:gap-1 md:px-2.5 md:text-[11px]";

  return children({
    transport: (
      <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-rule bg-paper p-0.5">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className={transportButtonClass}
          aria-label={copy.tts.playAria}
          disabled={!location || phase === "loading"}
          onClick={() => void play()}
        >
          <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden md:inline">{copy.tts.play}</span>
        </Button>

        {showSessionControls ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className={transportButtonClass}
            aria-label={phase === "paused" ? copy.tts.resume : copy.tts.pause}
            disabled={!canPause}
            onClick={togglePause}
          >
            {phase === "paused" ? (
              <>
                <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden md:inline">{copy.tts.resume}</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden md:inline">{copy.tts.pause}</span>
              </>
            )}
          </Button>
        ) : null}

        {showSessionControls ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className={transportButtonClass}
            aria-label={copy.tts.stop}
            onClick={stop}
          >
            <Square className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">{copy.tts.stop}</span>
          </Button>
        ) : null}
      </div>
    ),
    renderSettings: (layout) => (
      <VoiceSpeedSelects
        layout={layout}
        voice={voice}
        speed={speed}
        busy={busy}
        onVoiceChange={(next) => setVoiceOverride(next)}
        onSpeedChange={setSpeed}
      />
    ),
  });
}

function VoiceSpeedSelects({
  layout,
  voice,
  speed,
  busy,
  onVoiceChange,
  onSpeedChange,
}: {
  layout: "inline" | "stack";
  voice: KokoroVoiceId;
  speed: number;
  busy: boolean;
  onVoiceChange: (voice: KokoroVoiceId) => void;
  onSpeedChange: (speed: number) => void;
}) {
  const stacked = layout === "stack";
  const triggerClass = stacked
    ? "h-9 w-full border-rule bg-paper text-xs text-ink-soft"
    : "h-8 border-rule bg-paper text-[11px] text-ink-soft";

  const voiceSelect = (
    <Select
      value={voice}
      onValueChange={(next) => onVoiceChange(next as KokoroVoiceId)}
      disabled={busy}
    >
      <SelectTrigger
        className={stacked ? triggerClass : `${triggerClass} w-[132px]`}
        aria-label={copy.tts.voice}
      >
        <SelectValue placeholder={copy.tts.voice} />
      </SelectTrigger>
      <SelectContent>
        {KOKORO_VOICE_OPTIONS.map((id) => (
          <SelectItem key={id} value={id}>
            {id.replace(/_/g, " ")}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const speedSelect = (
    <Select
      value={String(speed)}
      onValueChange={(next) => onSpeedChange(Number(next))}
      disabled={busy}
    >
      <SelectTrigger
        className={stacked ? triggerClass : `${triggerClass} w-[88px]`}
        aria-label={copy.tts.speed}
      >
        <SelectValue placeholder={copy.tts.speed} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="0.75">0.75×</SelectItem>
        <SelectItem value="1">1×</SelectItem>
        <SelectItem value="1.1">1.1×</SelectItem>
        <SelectItem value="1.25">1.25×</SelectItem>
        <SelectItem value="1.5">1.5×</SelectItem>
      </SelectContent>
    </Select>
  );

  if (!stacked) {
    return (
      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
        {voiceSelect}
        {speedSelect}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
        {copy.reader.readAloud}
      </p>
      <label className="flex flex-col gap-1">
        <span className="text-[11px] text-ink-muted">{copy.tts.voice}</span>
        {voiceSelect}
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-[11px] text-ink-muted">{copy.tts.speed}</span>
        {speedSelect}
      </label>
    </div>
  );
}

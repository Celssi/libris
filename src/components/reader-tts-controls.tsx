"use client";

import type { Rendition } from "epubjs";
import { Loader2, Pause, Play, Square, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { cancelReaderTtsPlayback, runReaderTtsSession } from "@/lib/tts/reader-tts-session";
import { speechLangFromBookLanguage } from "@/lib/tts/speech-lang";
import { pauseKokoroPlayback, resumeKokoroPlayback } from "@/lib/tts/kokoro-engine";
import {
  defaultVoiceForLanguage,
  isKokoroVoiceId,
  KOKORO_VOICE_OPTIONS,
  type KokoroVoiceId,
} from "@/lib/tts/voice-map";

export type ReaderTtsControlsProps = {
  bookLanguage: string | null;
  location: string | null;
  renditionRef: React.RefObject<Rendition | null>;
  applyProgressFromTts: (cfi: string) => void;
  onHighlight?: (startCfi: string, endCfi: string) => void;
  onHighlightClear?: () => void;
  /** Register a global stop fn so parent can stop TTS when the user turns pages manually */
  onRegisterStop?: (stop: () => void) => void;
  onTtsActiveChange?: (active: boolean) => void;
};

export function ReaderTtsControls({
  bookLanguage,
  location,
  renditionRef,
  applyProgressFromTts,
  onHighlight,
  onHighlightClear,
  onRegisterStop,
  onTtsActiveChange,
}: ReaderTtsControlsProps) {
  const [voice, setVoice] = useState<KokoroVoiceId>(() => defaultVoiceForLanguage(bookLanguage));
  const [speed, setSpeed] = useState(1);
  const [phase, setPhase] = useState<"idle" | "loading" | "playing" | "paused" | "error">("idle");
  const [statusLine, setStatusLine] = useState<string | null>(null);

  const shouldContinueRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const pausedRef = useRef(false);

  useEffect(() => {
    setVoice(defaultVoiceForLanguage(bookLanguage));
  }, [bookLanguage]);

  const speechLang = speechLangFromBookLanguage(bookLanguage);

  const stop = useCallback(() => {
    shouldContinueRef.current = false;
    abortRef.current?.abort();
    abortRef.current = null;
    cancelReaderTtsPlayback();
    pausedRef.current = false;
    setPhase("idle");
    setStatusLine(null);
    onHighlightClear?.();
    onTtsActiveChange?.(false);
  }, [onHighlightClear, onTtsActiveChange]);

  useEffect(() => {
    onRegisterStop?.(stop);
    return () => onRegisterStop?.(() => {});
  }, [onRegisterStop, stop]);

  const togglePause = useCallback(() => {
    if (phase !== "playing" && phase !== "paused") return;
    if (phase === "playing") {
      pausedRef.current = true;
      pauseKokoroPlayback();
      setPhase("paused");
      setStatusLine("Paused");
    } else {
      pausedRef.current = false;
      resumeKokoroPlayback();
      setPhase("playing");
      setStatusLine(null);
    }
  }, [phase]);

  const play = useCallback(async () => {
    const rendition = renditionRef.current;
    if (!rendition || !location) {
      setPhase("error");
      setStatusLine("Open a page first, then start TTS.");
      return;
    }

    stop();
    shouldContinueRef.current = true;
    pausedRef.current = false;
    onTtsActiveChange?.(true);
    setPhase("loading");
    setStatusLine(null);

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
        waitWhilePaused: async () => {
          while (pausedRef.current && shouldContinueRef.current && !ac.signal.aborted) {
            await new Promise((r) => setTimeout(r, 80));
          }
        },
        onHighlight: (startCfi, endCfi) => {
          onHighlight?.(startCfi, endCfi);
        },
        onProgressCfi: (cfi) => {
          applyProgressFromTts(cfi);
        },
        onStatus: (s) => {
          if (s.phase === "loading") {
            setPhase("loading");
          } else if (s.phase === "ready") {
            setPhase("playing");
            setStatusLine(s.message ?? null);
          } else if (s.phase === "synthesizing") {
            setPhase("playing");
            setStatusLine("Synthesizing…");
          } else if (s.phase === "playing") {
            setPhase("playing");
            setStatusLine(null);
          } else if (s.phase === "error") {
            setPhase("error");
            setStatusLine(s.message ?? "Error");
          }
        },
      });
      setPhase("idle");
      setStatusLine(null);
    } catch (e) {
      const aborted = ac.signal.aborted || (e instanceof DOMException && e.name === "AbortError");
      if (aborted) {
        setPhase("idle");
        setStatusLine(null);
      } else {
        setPhase("error");
        setStatusLine(e instanceof Error ? e.message : "TTS failed");
      }
    } finally {
      onTtsActiveChange?.(false);
      abortRef.current = null;
    }
  }, [
    applyProgressFromTts,
    bookLanguage,
    location,
    onHighlight,
    onTtsActiveChange,
    renditionRef,
    speechLang,
    speed,
    stop,
    voice,
  ]);

  const busy = phase === "loading" || phase === "playing";
  const canPause = phase === "playing" || phase === "paused";

  return (
    <div className="flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-2">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <Select value={voice} onValueChange={(v) => setVoice(v as KokoroVoiceId)} disabled={busy}>
          <SelectTrigger className="h-8 w-[132px] border-rule bg-paper text-[11px] text-ink-soft">
            <SelectValue placeholder="Voice" />
          </SelectTrigger>
          <SelectContent>
            {KOKORO_VOICE_OPTIONS.map((id) => (
              <SelectItem key={id} value={id}>
                {id.replace(/_/g, " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={String(speed)} onValueChange={(v) => setSpeed(Number(v))} disabled={busy}>
          <SelectTrigger className="h-8 w-[88px] border-rule bg-paper text-[11px] text-ink-soft">
            <SelectValue placeholder="Speed" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0.75">0.75×</SelectItem>
            <SelectItem value="1">1×</SelectItem>
            <SelectItem value="1.1">1.1×</SelectItem>
            <SelectItem value="1.25">1.25×</SelectItem>
            <SelectItem value="1.5">1.5×</SelectItem>
          </SelectContent>
        </Select>

        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="h-8 gap-1 px-2 sm:px-2.5 text-[11px]"
          aria-label="Play read-aloud"
          disabled={!location || phase === "loading"}
          onClick={() => void play()}
        >
          <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Play</span>
        </Button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1 px-2 sm:px-2.5 text-[11px]"
          aria-label={phase === "paused" ? "Resume" : "Pause"}
          disabled={!canPause}
          onClick={togglePause}
        >
          {phase === "paused" ? (
            <>
              <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Resume</span>
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Pause</span>
            </>
          )}
        </Button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1 px-2 sm:px-2.5 text-[11px]"
          aria-label="Stop"
          disabled={phase === "idle"}
          onClick={stop}
        >
          <Square className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Stop</span>
        </Button>
      </div>

      <div
        className={cn(
          "flex min-h-[1.25rem] max-w-[220px] items-center gap-1 text-[10px] text-ink-muted sm:max-w-[280px]",
          phase === "error" && "text-danger-ink",
        )}
      >
        {phase === "loading" ? (
          <>
            <Loader2
              className="h-3.5 w-3.5 shrink-0 animate-spin text-ink-muted"
              aria-hidden="true"
            />
            <span className="sr-only">Loading text-to-speech model</span>
          </>
        ) : (
          <>
            <Volume2 className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
            <span className="truncate" title={statusLine ?? ""}>
              {phase === "playing" && (statusLine ?? "Playing")}
              {phase === "paused" && (statusLine ?? "Paused")}
              {phase === "idle" && (statusLine ?? "Read-aloud")}
              {phase === "error" && (statusLine ?? "Error")}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

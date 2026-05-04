"use client";

import type { Rendition } from "epubjs";
import { Loader2, Pause, Play, Square } from "lucide-react";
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

export type TtsPhase = "idle" | "loading" | "playing" | "paused" | "error";

export type ReaderTtsControlsProps = {
  bookLanguage: string | null;
  location: string | null;
  renditionRef: React.RefObject<Rendition | null>;
  applyProgressFromTts: (cfi: string) => void;
  /** Register a global stop fn so parent can stop TTS when the user turns pages manually */
  onRegisterStop?: (stop: () => void) => void;
  onTtsActiveChange?: (active: boolean) => void;
  /** Called whenever phase or status message changes — lets parent render status elsewhere */
  onStatusChange?: (phase: TtsPhase, statusLine: string | null) => void;
};

export function ReaderTtsControls({
  bookLanguage,
  location,
  renditionRef,
  applyProgressFromTts,
  onRegisterStop,
  onTtsActiveChange,
  onStatusChange,
}: ReaderTtsControlsProps) {
  const [voice, setVoice] = useState<KokoroVoiceId>(() => defaultVoiceForLanguage(bookLanguage));
  const [speed, setSpeed] = useState(1);
  const [phase, setPhase] = useState<TtsPhase>("idle");
  const [statusLine, setStatusLine] = useState<string | null>(null);

  useEffect(() => {
    onStatusChange?.(phase, statusLine);
  }, [onStatusChange, phase, statusLine]);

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
    onTtsActiveChange?.(false);
  }, [onTtsActiveChange]);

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
    <div className="flex flex-wrap items-center gap-1.5 sm:flex-nowrap">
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

      <div className="flex items-center gap-1.5">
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
    </div>
  );
}

import type { TtsPhase } from "@/components/reader-tts-controls";
import { StatusMessage } from "@/components/ui/status-message";
import { Loader2, Volume2 } from "lucide-react";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/utils";
import type { SaveState } from "@/components/reader/reader-styles";

export function TtsStatusDisplay({
  phase,
  statusLine,
}: {
  phase: TtsPhase;
  statusLine: string | null;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[1.25rem] max-w-[200px] items-center gap-1 text-[10px] text-ink-muted",
        phase === "error" && "text-danger-ink",
      )}
    >
      {phase === "loading" ? (
        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        <>
          <Volume2 className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
          <span className="truncate" title={statusLine ?? ""}>
            {phase === "playing" && (statusLine ?? copy.reader.playing)}
            {phase === "paused" && (statusLine ?? copy.reader.paused)}
            {phase === "idle" && copy.reader.readAloud}
            {phase === "error" && (statusLine ?? copy.reader.error)}
          </span>
        </>
      )}
    </div>
  );
}

export function SaveIndicator({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state.kind === "idle") return null;

  if (state.kind === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="rounded-md border border-danger-ink/20 bg-danger-soft px-2.5 py-1 text-[11px] font-medium text-danger-ink hover:bg-danger-soft/80"
        title={state.message}
      >
        {copy.reader.saveFailed}
      </button>
    );
  }

  return (
    <span
      className={cn(
        "hidden rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums sm:inline-flex",
        state.kind === "saving"
          ? "bg-paper-sunk text-ink-muted"
          : "bg-success-soft text-success-ink",
      )}
    >
      {state.kind === "saving" ? copy.reader.saving : copy.reader.saved}
    </span>
  );
}

export function ReaderMessage({
  title,
  description,
  primaryAction,
  secondaryAction,
  tone = "neutral",
}: {
  title: string;
  description: string;
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  tone?: "neutral" | "danger";
}) {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-6 py-16 text-ink">
      <div className="w-full max-w-md space-y-4 text-center">
        <StatusMessage
          tone={tone === "danger" ? "danger" : "neutral"}
          title={title}
          className="text-left"
        >
          {description}
        </StatusMessage>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {primaryAction}
          {secondaryAction}
        </div>
      </div>
    </main>
  );
}

export function ReaderLoadingShell({ message }: { message: string }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper text-ink">
      <div className="flex items-center gap-3 rounded-lg border border-rule bg-paper-raised px-5 py-4 text-sm text-ink-soft shadow-paper">
        <span className="inline-block h-2 w-2 animate-pulse-soft rounded-full bg-accent" />
        {message}
      </div>
    </main>
  );
}

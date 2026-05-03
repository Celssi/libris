import * as React from "react";
import { AlertCircle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const statusVariants = cva(
  "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm",
  {
    variants: {
      tone: {
        neutral: "border-rule bg-paper-sunk text-ink-soft",
        info: "border-info-ink/15 bg-info-soft text-info-ink",
        success: "border-success-ink/15 bg-success-soft text-success-ink",
        danger: "border-danger-ink/15 bg-danger-soft text-danger-ink",
        progress: "border-rule bg-paper-sunk text-ink-soft",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  },
);

const iconMap = {
  neutral: Info,
  info: Info,
  success: CheckCircle2,
  danger: AlertCircle,
  progress: Loader2,
} as const;

export interface StatusMessageProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof statusVariants> {
  title?: string;
  onDismiss?: () => void;
  dismissLabel?: string;
}

export function StatusMessage({
  className,
  tone = "neutral",
  title,
  children,
  onDismiss,
  dismissLabel = "Dismiss",
  ...props
}: StatusMessageProps) {
  const Icon = iconMap[tone ?? "neutral"];
  return (
    <div
      className={cn(statusVariants({ tone }), "relative animate-fade-in", className)}
      role={tone === "danger" ? "alert" : "status"}
      {...props}
    >
      <Icon
        className={cn(
          "mt-0.5 h-4 w-4 shrink-0",
          tone === "progress" && "animate-spin",
        )}
        aria-hidden="true"
      />
      <div className="flex-1 space-y-0.5 leading-snug">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <p className="text-[13px] opacity-90">{children}</p> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="ml-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-current/15 bg-transparent text-current/70 hover:bg-current/10 hover:text-current"
          aria-label={dismissLabel}
          title={dismissLabel}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

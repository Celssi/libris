import { cva, type VariantProps } from "class-variance-authority";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        default: "border-rule bg-paper-sunk text-ink-soft",
        accent: "border-accent/20 bg-accent-soft text-accent-ink",
        outline: "border-rule-strong bg-transparent text-ink-soft",
        success: "border-success-ink/20 bg-success-soft text-success-ink",
        danger: "border-danger-ink/20 bg-danger-soft text-danger-ink",
        info: "border-info-ink/20 bg-info-soft text-info-ink",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export type BadgeVariantProps = VariantProps<typeof badgeVariants>;

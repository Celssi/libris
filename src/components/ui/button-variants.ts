import { cva, type VariantProps } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background,color,border-color,box-shadow,transform] duration-150 ease-out disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-paper active:translate-y-px",
  {
    variants: {
      variant: {
        default: "bg-accent text-white shadow-paper hover:bg-accent-hover",
        secondary: "bg-accent-soft text-accent-ink hover:bg-accent-soft-hover",
        outline:
          "border border-rule-strong bg-paper-raised text-ink-soft hover:border-accent/60 hover:text-ink",
        ghost: "bg-transparent text-ink-soft hover:bg-paper-sunk hover:text-ink",
        subtle: "bg-paper-sunk text-ink-soft hover:bg-rule",
        link: "text-accent underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        default: "h-10 px-4 text-sm rounded-lg",
        sm: "h-8 px-3 text-xs rounded-md",
        lg: "h-12 px-6 text-base rounded-xl",
        icon: "h-10 w-10 rounded-lg",
        "icon-sm": "h-8 w-8 rounded-md",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;

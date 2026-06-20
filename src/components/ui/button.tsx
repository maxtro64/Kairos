import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex h-10 min-w-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground shadow-[0_0_22px_rgb(255_255_255/0.12)] hover:opacity-90",
        secondary:
          "border border-border bg-secondary text-secondary-foreground backdrop-blur-xl hover:bg-card-hover",
        ghost:
          "bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:opacity-90",
        ai: "bg-ai text-ai-foreground shadow-[0_0_24px_rgb(168_85_247/0.28)] hover:opacity-90",
        challenge:
          "bg-challenge text-challenge-foreground shadow-[0_0_24px_rgb(249_115_22/0.25)] hover:opacity-90",
        revision: "bg-revision text-revision-foreground shadow-[0_0_24px_rgb(56_189_248/0.22)] hover:opacity-90",
        focus: "bg-focus text-focus-foreground shadow-[0_0_24px_rgb(16_185_129/0.22)] hover:opacity-90",
      },
      size: {
        sm: "h-9 px-3",
        md: "h-10 px-4",
        lg: "h-12 rounded-2xl px-5 text-base font-semibold",
        icon: "size-9 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";

  return <Comp className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };

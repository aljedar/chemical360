import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-2xl text-sm font-semibold tracking-tight ring-offset-background transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.96] shadow-sm",
  {
    variants: {
      variant: {
        default: "bg-gradient-to-r from-[#17686F] to-[#008F72] text-white hover:from-[#008F72] hover:to-[#17686F] hover:shadow-xl hover:shadow-[#17686F]/20 border-0",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-slate-200 bg-background hover:bg-slate-50 hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent/10 hover:text-accent-foreground shadow-none",
        link: "text-primary underline-offset-4 hover:underline shadow-none",
        
        // ELEGANT MODERN VARIANTS
        gradient: "bg-gradient-to-br from-[#17686F] to-[#07292A] text-white hover:opacity-90 hover:shadow-xl hover:shadow-[#17686F]/30 border-0 shadow-md",
        accent: "bg-gradient-to-br from-amber-400 to-orange-500 text-white hover:opacity-90 hover:shadow-xl hover:shadow-amber-500/30 border-0 shadow-md",
        glass: "bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-white/20 shadow-none",
      },
      size: {
        default: "h-12 px-8 py-3",
        sm: "h-9 px-4 text-xs rounded-xl",
        lg: "h-14 px-10 text-lg rounded-[20px]",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }

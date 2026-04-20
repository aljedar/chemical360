import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-full border border-transparent px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-indigo-600 text-white shadow-sm shadow-indigo-200",
        secondary:
          "bg-slate-100 text-slate-600 border-slate-200/50",
        destructive:
          "bg-rose-50 text-rose-600 border-rose-100 shadow-sm shadow-rose-100",
        success:
          "bg-emerald-50 text-emerald-600 border-emerald-100 shadow-sm shadow-emerald-100",
        outline:
          "border-indigo-100 bg-white text-indigo-600 shadow-sm",
        ghost:
          "bg-transparent text-slate-500 hover:bg-slate-50",
        accent: "bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-amber-200",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }

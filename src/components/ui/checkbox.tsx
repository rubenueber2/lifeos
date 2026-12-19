import * as C from '@radix-ui/react-checkbox'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Checkbox({ className, ...p }: React.ComponentProps<typeof C.Root>) {
  return (
    <C.Root
      className={cn('flex size-5 shrink-0 items-center justify-center rounded border border-border bg-background data-[state=checked]:border-primary data-[state=checked]:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
      {...p}
    >
      <C.Indicator><Check className="size-3.5 text-primary-foreground" strokeWidth={3} /></C.Indicator>
    </C.Root>
  )
}

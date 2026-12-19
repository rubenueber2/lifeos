import * as React from 'react'
import { cn } from '@/lib/utils'

export const Badge = ({ className, style, ...p }: React.HTMLAttributes<HTMLSpanElement>) => (
  <span
    className={cn('inline-flex items-center gap-1 rounded-full border border-transparent px-2 py-0.5 text-[11px] font-medium', className)}
    style={style}
    {...p}
  />
)

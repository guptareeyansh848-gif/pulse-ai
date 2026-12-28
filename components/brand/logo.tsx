import Link from 'next/link'
import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-8', className)}>
      <rect x="1" y="1" width="30" height="30" rx="9" className="fill-primary/10 stroke-primary/40" strokeWidth="1" />
      <path
        d="M5 17h6l2.5-6 4 11 3-8 1.5 3H27"
        fill="none"
        className="stroke-primary"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Logo({ href = '/', className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn('flex items-center gap-2.5 rounded-md focus-visible:outline-2', className)}>
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-[0.18em] text-foreground">
        PULSE<span className="text-primary"> AI</span>
      </span>
    </Link>
  )
}

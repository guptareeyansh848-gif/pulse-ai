import { SiteFooter } from '@/components/landing/sections'
import { SiteHeader } from '@/components/landing/site-header'

export function InfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-16 sm:px-6 md:py-24">
        <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground md:text-4xl">{title}</h1>
        <div className="flex flex-col gap-6 text-pretty text-base leading-relaxed text-muted-foreground [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-foreground">
          {children}
        </div>
      </main>
      <SiteFooter />
    </>
  )
}

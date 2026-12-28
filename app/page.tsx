import { Hero } from '@/components/landing/hero'
import { Features, HowItWorks, Pricing, SiteFooter } from '@/components/landing/sections'
import { SiteHeader } from '@/components/landing/site-header'

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <Pricing />
      </main>
      <SiteFooter />
    </>
  )
}

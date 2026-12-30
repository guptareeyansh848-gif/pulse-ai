import { Hero } from '@/components/landing/hero'
import { SiteHeader } from '@/components/landing/site-header'
import { Features, HowItWorks, Pricing, SiteFooter } from '@/components/landing/sections'

export default function HomePage() {
  return (
    <main>
      <SiteHeader />
      <Hero />
      <Features />
      <HowItWorks />
      <Pricing />
      <SiteFooter />
    </main>
  )
}

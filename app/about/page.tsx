import type { Metadata } from 'next'
import Link from 'next/link'
import { InfoPage } from '@/components/landing/info-page'

export const metadata: Metadata = { title: 'About' }

export default function AboutPage() {
  return (
    <InfoPage title="About PULSE AI">
      <p>
        PULSE AI is a business decision assistant being built for small and medium-sized Indian retailers — kirana stores,
        general stores and specialty shops that already have sales and stock data in billing software or spreadsheets, but
        no time to analyse it.
      </p>
      <p>
        The product reads simple CSV files and turns them into a clear view of revenue, best-sellers, slowing products and
        stock that needs reordering. Every number and suggestion is calculated from your data, and the method is shown so
        you can check it.
      </p>
      <h2>Current status</h2>
      <p>
        This is an early-access demo. The Business Assistant currently uses transparent rule-based calculations; no AI
        language model is connected yet. The sample data shown on first launch is illustrative and does not represent a real
        business.
      </p>
      <h2 id="contact" className="scroll-mt-24">
        Contact
      </h2>
      <p>
        Public contact details will be published when early access opens. In the meantime you can explore the full product
        on the{' '}
        <Link href="/dashboard" className="text-primary hover:underline">
          dashboard
        </Link>{' '}
        with sample data or your own CSV files.
      </p>
    </InfoPage>
  )
}

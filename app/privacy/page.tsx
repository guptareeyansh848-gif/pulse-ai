import type { Metadata } from 'next'
import { InfoPage } from '@/components/landing/info-page'

export const metadata: Metadata = { title: 'Privacy' }

export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy">
      <h2>Your business files</h2>
      <p>
        CSV files you upload are parsed inside your browser. Their contents are not sent to or stored on any server. They
        are kept in memory only for the current tab and are cleared when you refresh or close it.
      </p>
      <h2>Business Assistant</h2>
      <p>
        Questions you ask the assistant are answered by rule-based calculations that also run in your browser. Nothing is
        sent to an AI provider.
      </p>
      <h2>Analytics</h2>
      <p>
        This site uses privacy-friendly, cookie-free page-view analytics to understand which pages are visited. It does not
        collect the contents of your files or questions.
      </p>
      <h2>Language preference</h2>
      <p>Your chosen interface language (English or Hindi) is remembered in your browser so the site opens in the same language next time.</p>
    </InfoPage>
  )
}

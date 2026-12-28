import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono, Noto_Sans_Devanagari } from 'next/font/google'
import { DataProvider } from '@/components/providers/data-provider'
import { LanguageProvider } from '@/components/providers/language-provider'
import './globals.css'

const _geist = Geist({ subsets: ['latin'] })
const _geistMono = Geist_Mono({ subsets: ['latin'] })
// Devanagari fallback so Hindi text renders cleanly alongside Geist.
const _devanagari = Noto_Sans_Devanagari({ subsets: ['devanagari'], weight: ['400', '500', '600', '700'] })

export const metadata: Metadata = {
  title: {
    default: 'PULSE AI — Business decision assistant for Indian retailers',
    template: '%s · PULSE AI',
  },
  description:
    'PULSE AI analyses your sales and inventory CSVs to show what is selling, what needs restocking and why revenue is changing. Available in English and Hindi.',
  generator: 'v0.app',
  icons: {
    icon: '/icon.svg',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#060a14',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <body className="font-sans antialiased">
        <LanguageProvider>
          <DataProvider>{children}</DataProvider>
        </LanguageProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}

import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'CloudTech - Secure File Sharing',
  description: 'Upload and download files securely with password protection',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

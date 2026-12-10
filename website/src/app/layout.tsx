import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { ThemeProvider } from '@/components/ThemeProvider';
import { ServiceWorkerRegistrar } from '@/components/ServiceWorkerRegistrar';
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION, REPO_URL } from '@/lib/site';

// next/font downloads the font at build time and serves it from this origin,
// so the browser never contacts a third-party font host.
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-jetbrains-mono',
});

const TITLE = 'Solana Wallet Toolkit: Solana Keypair and Vanity Address Generator';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  keywords: [
    'solana',
    'wallet',
    'vanity address',
    'keypair',
    'ed25519',
    'solana vanity address generator',
    'solana keypair generator',
    'mcp server',
  ],
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: TITLE,
    description: SITE_DESCRIPTION,
    url: '/',
    images: [{ url: '/icon-512.png', width: 512, height: 512, alt: 'Solana Wallet Toolkit logo' }],
  },
  twitter: {
    card: 'summary',
    title: TITLE,
    description: SITE_DESCRIPTION,
    images: ['/icon-512.png'],
  },
};

export const viewport: Viewport = {
  themeColor: '#9945FF',
};

const author = { '@type': 'Person', name: 'nirholas', url: 'https://github.com/nirholas' };

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: 'en',
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${SITE_URL}/#app`,
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Web browser',
      featureList: [
        'Generate Solana keypairs',
        'Vanity address generator with prefix and suffix matching',
        'Batch keypair generation',
        'Restore a keypair from a JSON array or Base58 secret key',
        'Sign and verify messages with Ed25519',
        'Validate addresses and keypairs',
        'Vanity difficulty estimator',
      ],
      author,
      isBasedOn: `${REPO_URL}`,
    },
    {
      '@type': 'SoftwareSourceCode',
      '@id': `${REPO_URL}#code`,
      name: 'solana-wallet-toolkit',
      codeRepository: REPO_URL,
      programmingLanguage: ['Rust', 'TypeScript'],
      description: SITE_DESCRIPTION,
      author,
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`dark ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-black text-white antialiased dark:bg-black dark:text-white">
        <div className="relative min-h-screen flex flex-col">
          {/* Grid background */}
          <div className="fixed inset-0 bg-grid opacity-100 pointer-events-none" />
          <div className="fixed inset-0 bg-gradient-to-b from-black via-transparent to-black pointer-events-none" />

          <ThemeProvider>
            <Navigation />
            <main className="relative z-10 flex-1">{children}</main>
            <Footer />
            <ServiceWorkerRegistrar />
          </ThemeProvider>
        </div>
      </body>
    </html>
  );
}

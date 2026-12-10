import type { Metadata } from 'next';
import { SITE_NAME } from './site';

/**
 * Per-page metadata. Next.js replaces (does not deep-merge) openGraph and
 * twitter from the root layout, so each page repeats the image fields here.
 */
export function pageMetadata(opts: { title: string; description: string; path: string }): Metadata {
  const fullTitle = `${opts.title} | ${SITE_NAME}`;
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: opts.path },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title: fullTitle,
      description: opts.description,
      url: opts.path,
      images: [{ url: '/icon-512.png', width: 512, height: 512, alt: 'Solana Wallet Toolkit logo' }],
    },
    twitter: {
      card: 'summary',
      title: fullTitle,
      description: opts.description,
      images: ['/icon-512.png'],
    },
  };
}

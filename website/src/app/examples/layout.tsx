import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Code Examples',
  description:
    'Copy-paste Rust and TypeScript examples for generating Solana keypairs, searching vanity addresses, signing and verifying messages with Ed25519, and restoring keypairs.',
  path: '/examples',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

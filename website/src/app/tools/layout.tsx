import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Solana Wallet Tools',
  description:
    'Browser tools to generate Solana keypairs, search vanity addresses, batch generate, restore, sign and verify messages, validate addresses and estimate vanity difficulty. Keys are generated in your browser.',
  path: '/tools',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

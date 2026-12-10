import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Documentation',
  description:
    'How to install and use the Solana Wallet Toolkit: the Rust CLI, the TypeScript CLI and library, shell scripts, flags, output format and security practices for generating Solana vanity addresses.',
  path: '/docs',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

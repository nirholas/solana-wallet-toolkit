import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'MCP Server for Solana Wallets',
  description:
    'A Model Context Protocol server that gives AI assistants tools to generate Solana keypairs and vanity addresses, sign and verify messages, validate addresses and restore keypairs. Install with npx.',
  path: '/mcp',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

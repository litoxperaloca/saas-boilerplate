import type { Metadata } from 'next';
import { Space_Grotesk } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { siteConfig } from '@/lib/site-config';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
});

const metadataBase = (() => {
  try {
    return new URL(siteConfig.publicUrl);
  } catch {
    return new URL('http://localhost:3000');
  }
})();

export const metadata: Metadata = {
  metadataBase,
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.publicUrl,
    siteName: siteConfig.name,
    images: siteConfig.logoUrl
      ? [
          {
            url: siteConfig.logoUrl,
            alt: `${siteConfig.name} logo`,
          },
        ]
      : undefined,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.name,
    description: siteConfig.description,
    images: siteConfig.logoUrl ? [siteConfig.logoUrl] : undefined,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={spaceGrotesk.variable} suppressHydrationWarning>
        <Script id="init-theme" strategy="beforeInteractive">
          {`
            try {
              var savedTheme = localStorage.getItem('site-theme');
              if (savedTheme) {
                document.documentElement.setAttribute('data-theme', savedTheme);
              }
            } catch (error) {}
          `}
        </Script>
        {children}
      </body>
    </html>
  );
}

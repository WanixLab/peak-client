import type { Metadata } from 'next';
import { Kanit, Geist_Mono } from 'next/font/google';
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript';
import Providers from '@/components/providers/Providers';
import { appConfig } from '@/config';
import { DEFAULT_FONT_SCALE, FONT_SCALE_VAR, fontScaleInitScript } from '@/lib/fontScale';
import './globals.css';

// Primary UI font. Kanit ships both Latin and Thai glyphs, so it covers the
// whole app in one family (see the font stack in `src/theme/theme.ts`).
const kanit = Kanit({
  variable: '--font-kanit',
  subsets: ['latin', 'thai'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: appConfig.name,
  description: appConfig.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang={appConfig.defaultLocale}
      suppressHydrationWarning
      className={`${kanit.variable} ${geistMono.variable} antialiased`}
      style={{ [FONT_SCALE_VAR]: DEFAULT_FONT_SCALE } as React.CSSProperties}
    >
      <body>
        {/* Sets the color-scheme class on <html> before paint (no flash). */}
        <InitColorSchemeScript attribute="class" defaultMode="system" />
        {fontScaleInitScript && <script dangerouslySetInnerHTML={{ __html: fontScaleInitScript }} />}
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

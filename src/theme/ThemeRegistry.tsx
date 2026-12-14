'use client';

import * as React from 'react';
import createCache from '@emotion/cache';
import type { EmotionCache } from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { useServerInsertedHTML } from 'next/navigation';
import { scaleFontSizes } from '@/lib/fontScale';
import { theme } from './theme';

/**
 * Emotion + MUI theme registry for the App Router.
 *
 * Collects the CSS emitted during a server render and flushes it into the
 * document <head> via `useServerInsertedHTML`, so MUI styles are present on
 * first paint (no flash of unstyled content). This is the manual equivalent
 * of `@mui/material-nextjs`'s AppRouterCacheProvider.
 */
export default function ThemeRegistry({ children }: { children: React.ReactNode }) {
  const [{ cache, flush }] = React.useState(() => {
    const cache: EmotionCache = createCache({ key: 'mui' });
    cache.compat = true;
    const prevInsert = cache.insert;
    let inserted: string[] = [];
    cache.insert = (selector, serialized, ...rest) => {
      if (cache.inserted[serialized.name] === undefined) {
        inserted.push(serialized.name);
      }
      // Every font size follows the app-wide scale (see `lib/fontScale`).
      return prevInsert(selector, { ...serialized, styles: scaleFontSizes(serialized.styles) }, ...rest);
    };
    const flush = () => {
      const prevInserted = inserted;
      inserted = [];
      return prevInserted;
    };
    return { cache, flush };
  });

  useServerInsertedHTML(() => {
    const names = flush();
    if (names.length === 0) return null;
    let styles = '';
    for (const name of names) {
      styles += cache.inserted[name];
    }
    return (
      <style
        data-emotion={`${cache.key} ${names.join(' ')}`}
        dangerouslySetInnerHTML={{ __html: styles }}
      />
    );
  });

  return (
    <CacheProvider value={cache}>
      {/* `system` = follow the OS until the user picks a scheme themselves. */}
      <ThemeProvider theme={theme} defaultMode="system">
        <CssBaseline />
        {children}
      </ThemeProvider>
    </CacheProvider>
  );
}

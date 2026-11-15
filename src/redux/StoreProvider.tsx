'use client';

import * as React from 'react';
import { Provider } from 'react-redux';
import { rootReducer } from './index';
import { makeStore } from './store';

/**
 * Wraps the app in a Redux provider, creating the store once per client via a
 * lazy state initializer (safe under React's strict purity rules).
 */
export default function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store] = React.useState(makeStore);

  // Dev only: the store outlives a Fast Refresh, so after a slice is edited it
  // would keep running the old reducers — new actions are silently ignored and
  // pages that read only from redux stay empty until a full reload. Swap in the
  // current reducers whenever this module (and so `rootReducer`) is refreshed.
  React.useEffect(() => {
    if (process.env.NODE_ENV !== 'production') store.replaceReducer(rootReducer);
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}

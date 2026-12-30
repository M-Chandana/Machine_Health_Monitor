import type { QueryClient, QueryKey } from '@tanstack/react-query';

import { itemsStartingWith, removeStartingWith, setItem } from './storage';

// Change the number when saved data gets a new shape, so old copies are not used.
const PREFIX = 'cache2:';
const OLD_PREFIX = 'query:';
const SAVE_EVERY_MS = 3_000;

type Saved = { data: unknown; updatedAt: number };

/**
 * Keep a copy of loaded data on the phone. Live readings arrive several times a second,
 * so changes are collected and written together.
 */
export function startSaving(client: QueryClient) {
  const changed = new Map<string, QueryKey>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const save = async () => {
    timer = undefined;
    const batch = [...changed];
    changed.clear();
    for (const [name, key] of batch) {
      const state = client.getQueryState(key);
      if (state?.data === undefined) continue;
      const saved: Saved = { data: state.data, updatedAt: state.dataUpdatedAt };
      await setItem(PREFIX + name, JSON.stringify(saved));
    }
  };

  const unsubscribe = client.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated' || event.action.type !== 'success') return;
    changed.set(JSON.stringify(event.query.queryKey), event.query.queryKey);
    timer ??= setTimeout(save, SAVE_EVERY_MS);
  });

  return () => {
    unsubscribe();
    clearTimeout(timer);
  };
}

/** Load the saved copies, with their original times, so screens open without a connection. */
export async function restoreSaved(client: QueryClient) {
  await removeStartingWith(OLD_PREFIX);
  for (const { key, value } of await itemsStartingWith(PREFIX)) {
    const { data, updatedAt } = JSON.parse(value) as Saved;
    client.setQueryData(JSON.parse(key.slice(PREFIX.length)), data, { updatedAt });
  }
}

export async function clearSaved(client: QueryClient) {
  client.clear();
  await removeStartingWith(PREFIX);
}

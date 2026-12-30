import {
  createContext,
  use,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react';

import { api } from '@/api/authorized';
import { ApiError, OfflineError } from '@/api/client';
import type { Alert } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import * as session from '@/auth/session';
import { useLive } from '@/live/LiveProvider';
import { upsertAlert } from '@/live/merge';
import { keys, queryClient } from '@/queries';

import { createAckQueue, type AckQueue, type PendingAck, type SendResult } from './ackQueue';
import { getItem, setItem } from './storage';

const AckContext = createContext<AckQueue | null>(null);

const showAlert = (alert: Alert) =>
  queryClient.setQueryData<Alert[]>(keys.alerts, (old) => old && upsertAlert(old, alert));

async function sendAck({ alertId, note }: PendingAck, userId: number): Promise<SendResult> {
  // Never send one person's acknowledgement as someone else.
  if (session.get()?.user.id !== userId) return { kind: 'retry' };
  try {
    showAlert(await api<Alert>(`/alerts/${alertId}/ack`, { method: 'POST', body: { note } }));
    return { kind: 'done' };
  } catch (error) {
    if (!(error instanceof ApiError)) {
      if (!(error instanceof OfflineError)) console.warn(error);
      return { kind: 'retry' };
    }
    if (error.status === 409) {
      const { alert } = error.body as { alert: Alert };
      showAlert(alert);
      return {
        kind: 'done',
        notice: `${alert.machine_name}: ${alert.acknowledged_by} acknowledged this first, so yours was not saved.`,
      };
    }
    // A signed-out user or a server problem can be solved by waiting. Other errors cannot.
    if (error.status === 401 || error.status >= 500) return { kind: 'retry' };
    return { kind: 'done', notice: `Acknowledgement not saved: ${error.message}` };
  }
}

export function AckProvider({ children }: PropsWithChildren) {
  const userId = useAuth().user?.id;
  const { connected } = useLive();

  // Each user has their own queue, which stays on the phone after logout.
  const queue = useMemo(() => {
    if (!userId) return null;
    const key = `acks:${userId}`;
    return createAckQueue({
      load: () => getItem(key),
      save: (value) => setItem(key, value),
      send: (ack) => sendAck(ack, userId),
    });
  }, [userId]);

  useEffect(() => {
    queue?.start().then(queue.flush);
  }, [queue]);

  useEffect(() => {
    if (connected) void queue?.flush();
  }, [connected, queue]);

  return <AckContext value={queue}>{children}</AckContext>;
}

const idle = { pending: [] as PendingAck[], notice: null };
const noSubscription = () => () => {};

export function useAcks() {
  const queue = use(AckContext);
  const state = useSyncExternalStore(
    queue?.subscribe ?? noSubscription,
    queue?.getState ?? (() => idle),
  );
  return { ...state, acknowledge: queue?.add, clearNotice: queue?.clearNotice };
}

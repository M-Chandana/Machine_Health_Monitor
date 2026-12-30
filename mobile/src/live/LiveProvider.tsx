import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';
import { io } from 'socket.io-client';

import { refreshAccessToken } from '@/api/authorized';
import { API_URL, isDemo } from '@/api/config';
import type { Alert, Machine, Range, Reading, ReadingPoint } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import * as session from '@/auth/session';
import { keys, queryClient, showAlert } from '@/queries';

import { appendReading, applyReading } from './merge';

const RETRY_MS = 5_000;

const LiveContext = createContext({ connected: true });

export const useLive = () => use(LiveContext);

const ranges: Range[] = ['15m', '1h', '24h'];

function onReading(reading: Reading) {
  const machines = queryClient.getQueryData<Machine[]>(keys.machines);
  const wasSilent = machines?.some(
    (machine) => machine.id === reading.machine_id && machine.status === 'no_data',
  );
  queryClient.setQueryData<Machine[]>(keys.machines, (old) => old && applyReading(old, reading));
  // A machine that comes back may still have an open alert, which the server knows.
  if (wasSilent) queryClient.invalidateQueries({ queryKey: keys.machines });

  for (const range of ranges) {
    queryClient.setQueryData<ReadingPoint[]>(
      keys.readings(reading.machine_id, range),
      (old) => old && appendReading(old, reading, range),
    );
  }
}

function onAlert(alert: Alert) {
  showAlert(alert);
  queryClient.invalidateQueries({ queryKey: keys.machines });
}

function listenToDemo() {
  const listening = import('@/demo').then(({ demo }) =>
    demo.subscribe((event) =>
      event.type === 'reading' ? onReading(event.data) : onAlert(event.data),
    ),
  );
  return () => {
    void listening.then((stop) => stop());
  };
}

export function LiveProvider({ children }: PropsWithChildren) {
  const userId = useAuth().user?.id;
  const [connected, setConnected] = useState(true);

  useEffect(() => {
    if (!userId) return;
    if (isDemo) return listenToDemo();
    let retry: ReturnType<typeof setTimeout> | undefined;
    let closed = false;
    const socket = io(API_URL, {
      transports: ['websocket'],
      reconnectionDelayMax: RETRY_MS,
      auth: (send) => send({ token: session.get()?.access_token }),
    });

    socket.on('connect', () => {
      setConnected(true);
      // Fetch whatever was missed while the connection was down.
      queryClient.invalidateQueries();
    });
    socket.on('reading', onReading);
    socket.on('alert', onAlert);
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', async () => {
      setConnected(false);
      // An active socket retries by itself. Otherwise the server refused the token.
      if (socket.active) return;
      await refreshAccessToken().catch(() => undefined);
      if (!closed) retry = setTimeout(() => socket.connect(), RETRY_MS);
    });

    return () => {
      closed = true;
      clearTimeout(retry);
      socket.disconnect();
      setConnected(true);
    };
  }, [userId]);

  return <LiveContext value={{ connected }}>{children}</LiveContext>;
}

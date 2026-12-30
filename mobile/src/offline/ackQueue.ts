export type PendingAck = { alertId: number; note: string };

/** `retry` keeps the acknowledgement and stops, `done` removes it. */
export type SendResult = { kind: 'done'; notice?: string } | { kind: 'retry' };

type State = { pending: PendingAck[]; notice: string | null };

type Options = {
  load: () => Promise<string | null>;
  save: (value: string) => Promise<void>;
  send: (ack: PendingAck) => Promise<SendResult>;
};

/**
 * Holds acknowledgements until the server has answered. Everything goes through here, so
 * sending online and sending later work the same way.
 */
export function createAckQueue({ load, save, send }: Options) {
  let state: State = { pending: [], notice: null };
  let sending: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  const update = (change: Partial<State>) => {
    state = { ...state, ...change };
    listeners.forEach((listener) => listener());
  };
  const setPending = async (pending: PendingAck[]) => {
    update({ pending });
    await save(JSON.stringify(pending));
  };

  const sendAll = async () => {
    while (state.pending.length > 0) {
      const next = state.pending[0];
      const result = await send(next);
      if (result.kind === 'retry') return;
      if (result.notice) update({ notice: result.notice });
      await setPending(state.pending.filter((ack) => ack.alertId !== next.alertId));
    }
  };
  const flush = () => {
    sending ??= sendAll().finally(() => {
      sending = null;
    });
    return sending;
  };

  return {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    start: async () => {
      const saved: PendingAck[] = JSON.parse((await load()) ?? '[]');
      if (saved.length > 0) update({ pending: [...saved, ...state.pending] });
    },
    add: async (ack: PendingAck) => {
      if (state.pending.some((item) => item.alertId === ack.alertId)) return;
      await setPending([...state.pending, ack]);
      await flush();
    },
    flush,
    clearNotice: () => update({ notice: null }),
  };
}

export type AckQueue = ReturnType<typeof createAckQueue>;

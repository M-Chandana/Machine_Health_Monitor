import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createAckQueue, type PendingAck, type SendResult } from './ackQueue.ts';

function setup(saved: PendingAck[] = []) {
  const server = {
    online: false,
    received: [] as PendingAck[],
    notice: undefined as string | undefined,
  };
  const disk = { value: JSON.stringify(saved) };
  const queue = createAckQueue({
    load: async () => disk.value,
    save: async (value) => {
      disk.value = value;
    },
    send: async (ack): Promise<SendResult> => {
      if (!server.online) return { kind: 'retry' };
      server.received.push(ack);
      return { kind: 'done', notice: server.notice };
    },
  });
  return { server, disk, queue };
}

test('an acknowledgement made offline is saved, then sent once on reconnect', async () => {
  const { server, disk, queue } = setup();
  await queue.add({ alertId: 1, note: 'Oiled' });
  assert.deepEqual(JSON.parse(disk.value), [{ alertId: 1, note: 'Oiled' }]);

  server.online = true;
  await Promise.all([queue.flush(), queue.flush()]);
  assert.deepEqual(server.received, [{ alertId: 1, note: 'Oiled' }]);
  assert.equal(disk.value, '[]');
});

test('acknowledgements survive an app restart and keep their order', async () => {
  const { server, queue } = setup([
    { alertId: 1, note: '' },
    { alertId: 2, note: '' },
  ]);
  server.online = true;
  await queue.start();
  await queue.flush();
  assert.deepEqual(
    server.received.map((ack) => ack.alertId),
    [1, 2],
  );
});

test('pressing twice queues one acknowledgement', async () => {
  const { queue } = setup();
  await queue.add({ alertId: 1, note: 'first' });
  await queue.add({ alertId: 1, note: 'second' });
  assert.deepEqual(queue.getState().pending, [{ alertId: 1, note: 'first' }]);
});

test('a conflict is reported and does not block the queue', async () => {
  const { server, queue } = setup();
  server.online = true;
  server.notice = 'Someone else was first.';
  await queue.add({ alertId: 1, note: '' });
  assert.equal(queue.getState().notice, 'Someone else was first.');
  assert.deepEqual(queue.getState().pending, []);
});

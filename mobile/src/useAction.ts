import { useState } from 'react';

/** Run something the user asked for, and keep track of whether it is busy or failed. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Something went wrong. Try again.');
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

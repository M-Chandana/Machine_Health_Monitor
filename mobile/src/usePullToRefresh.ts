import { useState } from 'react';

/** Show the spinner only for refreshes the user asked for, not for background ones. */
export function usePullToRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };
  return { refreshing, onRefresh };
}

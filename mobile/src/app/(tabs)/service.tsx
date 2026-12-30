import { router } from 'expo-router';
import { FlatList } from 'react-native';

import { useAuth } from '@/auth/AuthContext';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { OfflineBanner } from '@/components/OfflineBanner';
import { TaskCard } from '@/components/TaskCard';
import { useMaintenance } from '@/queries';
import { space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';
import { usePullToRefresh } from '@/usePullToRefresh';

export default function ServiceScreen() {
  const styles = useStyles();
  const { user } = useAuth();
  const tasks = useMaintenance();
  const pull = usePullToRefresh(tasks.refetch);
  return (
    <>
      <OfflineBanner updatedAt={tasks.dataUpdatedAt} />
      <FlatList
        {...pull}
        contentContainerStyle={styles.list}
        data={tasks.data}
        keyExtractor={(task) => String(task.id)}
        ListHeaderComponent={
          user?.role === 'manager' ? (
            <Button label="Add maintenance task" onPress={() => router.push('/new-task')} />
          ) : undefined
        }
        ListEmptyComponent={
          <Message
            isLoading={tasks.isFetching && !tasks.data}
            error={tasks.data ? null : tasks.error}
            empty="No maintenance is planned."
            onRetry={tasks.refetch}
          />
        }
        renderItem={({ item }) => <TaskCard task={item} />}
      />
    </>
  );
}

const useStyles = makeStyles(() => ({ list: { padding: space.md, gap: space.md } }));

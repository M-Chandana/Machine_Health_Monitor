import { useMemo } from 'react';
import { SectionList, Text } from 'react-native';

import { AckNotice } from '@/components/AckNotice';
import { AlertCard } from '@/components/AlertCard';
import { Message } from '@/components/Message';
import { OfflineBanner } from '@/components/OfflineBanner';
import { useAlerts } from '@/queries';
import { space } from '@/theme';
import { usePullToRefresh } from '@/usePullToRefresh';
import { makeStyles } from '@/ThemeProvider';

export default function AlertsScreen() {
  const styles = useStyles();
  const alerts = useAlerts();
  const pull = usePullToRefresh(alerts.refetch);

  const sections = useMemo(() => {
    const all = alerts.data ?? [];
    return [
      { title: 'Active', data: all.filter((alert) => alert.status === 'active') },
      { title: 'Past', data: all.filter((alert) => alert.status === 'resolved') },
    ].filter((section) => section.data.length > 0);
  }, [alerts.data]);

  return (
    <>
      <OfflineBanner updatedAt={alerts.dataUpdatedAt} />
      <AckNotice />
      <SectionList
        {...pull}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        sections={sections}
        keyExtractor={(alert) => String(alert.id)}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={
          <Message
            isLoading={alerts.isFetching && !alerts.data}
            error={alerts.data ? null : alerts.error}
            empty="No alerts. All machines are within their limits."
            onRetry={alerts.refetch}
          />
        }
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" style={styles.heading}>
            {section.title} ({section.data.length})
          </Text>
        )}
        renderItem={({ item }) => <AlertCard alert={item} />}
      />
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  list: { padding: space.md, gap: space.sm },
  heading: { fontSize: 18, fontWeight: '700', color: colors.ink, marginTop: space.sm },
}));

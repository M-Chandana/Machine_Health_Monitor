import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { AlertCounts } from '@/components/AlertCounts';
import { Card } from '@/components/Card';
import { ExportButton } from '@/components/ExportButton';
import { Message } from '@/components/Message';
import { OfflineBanner } from '@/components/OfflineBanner';
import { Segments } from '@/components/Segments';
import { formatValue, metricNames, metrics } from '@/format';
import { useSummary } from '@/queries';
import { space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';

/** The server sends a plain UTC date, so show it without converting to local time. */
const formatDay = (date: string) =>
  new Date(date).toLocaleDateString([], { day: 'numeric', month: 'short', timeZone: 'UTC' });

const periods = [
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
];

export default function AnalyticsScreen() {
  const styles = useStyles();
  const [days, setDays] = useState(7);
  const summary = useSummary(days);
  if (!summary.data) {
    return (
      <>
        <View style={styles.content}>
          <Segments options={periods} value={days} onChange={setDays} />
        </View>
        <Message
          isLoading={summary.isFetching}
          error={summary.error}
          empty="No figures yet."
          onRetry={summary.refetch}
        />
      </>
    );
  }
  const { daily, alerts_per_machine, unacknowledged } = summary.data;

  return (
    <>
      <OfflineBanner updatedAt={summary.dataUpdatedAt} />
      <ScrollView contentContainerStyle={styles.content}>
        <Segments options={periods} value={days} onChange={setDays} />
        <Text style={styles.muted}>
          All machines, last {days} days. Each day runs from midnight to midnight UTC.
        </Text>
        <Card title="Alerts per machine">
          <Text style={styles.muted}>
            {unacknowledged === 0
              ? 'Every active alert has been acknowledged.'
              : `Active alerts nobody has acknowledged: ${unacknowledged}`}
          </Text>
          <AlertCounts machines={alerts_per_machine} />
          <ExportButton days={days} />
        </Card>
        {metricNames.map((metric) => (
          <Card key={metric} title={metrics[metric].label}>
            <View style={styles.row}>
              <Text style={[styles.cell, styles.muted]}>Day</Text>
              <Text style={[styles.cell, styles.number, styles.muted]}>Average</Text>
              <Text style={[styles.cell, styles.number, styles.muted]}>Maximum</Text>
            </View>
            {daily.map((day) => (
              <View key={day.date} style={styles.row}>
                <Text style={styles.cell}>{formatDay(day.date)}</Text>
                <Text style={[styles.cell, styles.number]}>
                  {formatValue(metric, day[metric].average)}
                </Text>
                <Text style={[styles.cell, styles.number]}>
                  {formatValue(metric, day[metric].maximum)}
                </Text>
              </View>
            ))}
          </Card>
        ))}
      </ScrollView>
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  content: { padding: space.md, gap: space.md },
  row: { flexDirection: 'row' },
  cell: { flex: 1, fontSize: 15, color: colors.ink },
  number: { textAlign: 'right', fontVariant: ['tabular-nums'] },
  muted: { fontSize: 13, color: colors.muted },
}));

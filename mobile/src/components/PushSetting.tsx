import { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { disablePush, enablePush, isPushEnabled, pushSupported } from '@/push';
import { colors, space, touchTarget } from '@/theme';

import { Card } from './Card';

export function PushSetting() {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (pushSupported) isPushEnabled().then(setEnabled);
  }, []);

  const change = async (next: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await (next ? enablePush() : disablePush());
      setEnabled(next);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not change notifications.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Notifications">
      {pushSupported ? (
        <View style={styles.row}>
          <Text style={styles.text}>Notify me about new alerts</Text>
          <Switch
            accessibilityLabel="Notify me about new alerts"
            disabled={busy}
            onValueChange={change}
            trackColor={{ true: colors.primary }}
            value={enabled}
          />
        </View>
      ) : (
        <Text style={styles.muted}>
          Push notifications need the installed app. They do not work in Expo Go or a browser.
        </Text>
      )}
      {error && (
        <Text role="alert" style={styles.error}>
          {error}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    minHeight: touchTarget,
  },
  text: { flexShrink: 1, fontSize: 15, color: colors.ink },
  muted: { fontSize: 13, color: colors.muted },
  error: { fontSize: 14, color: colors.danger },
});

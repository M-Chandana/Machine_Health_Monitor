import { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';

import { disablePush, enablePush, isPushEnabled, pushSupported } from '@/push';
import { space, touchTarget } from '@/theme';
import { makeStyles, useTheme } from '@/ThemeProvider';

import { Card } from './Card';

export function PushSetting() {
  const { colors } = useTheme();
  const styles = useStyles();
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
          Push notifications are not set up here. They need the installed app and do not work in
          Expo Go or a browser. New alerts still appear in the Alerts tab.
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

const useStyles = makeStyles((colors) => ({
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
}));

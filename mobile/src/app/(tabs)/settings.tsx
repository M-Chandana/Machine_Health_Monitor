import { useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { API_URL, isDemo } from '@/api/config';
import { useAuth } from '@/auth/AuthContext';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { PushSetting } from '@/components/PushSetting';
import { Segments } from '@/components/Segments';
import { useAcks } from '@/offline/AckProvider';
import { space } from '@/theme';
import { makeStyles, useTheme, type ThemeChoice } from '@/ThemeProvider';

const themes: { value: ThemeChoice; label: string }[] = [
  { value: 'system', label: 'Phone' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function SettingsScreen() {
  const styles = useStyles();
  const { user, signOut } = useAuth();
  const { pending } = useAcks();
  const { choice, setChoice } = useTheme();
  const [leaving, setLeaving] = useState(false);

  const logOut = async () => {
    setLeaving(true);
    await signOut();
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card title="Account">
        <Text style={styles.text}>{user?.email}</Text>
        <Text style={styles.muted}>
          {user?.role === 'operator'
            ? 'Operator: can acknowledge alerts and add notes'
            : 'Manager: can review alerts and analytics'}
        </Text>
        <Text style={styles.muted}>Server: {isDemo ? 'simulated in this browser' : API_URL}</Text>
      </Card>
      <Card title="Appearance">
        <Segments options={themes} value={choice} onChange={setChoice} />
      </Card>
      <PushSetting />
      {pending.length > 0 && (
        <Text style={styles.text}>
          Acknowledgements waiting to send: {pending.length}. If you log out, they stay on this
          phone and are sent the next time you sign in.
        </Text>
      )}
      <Button label="Log out" variant="danger" busy={leaving} onPress={logOut} />
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  content: { padding: space.md, gap: space.md },
  text: { fontSize: 15, color: colors.ink },
  muted: { fontSize: 13, color: colors.muted },
}));

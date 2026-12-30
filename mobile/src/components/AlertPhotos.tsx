import {
  launchCameraAsync,
  launchImageLibraryAsync,
  useCameraPermissions,
} from 'expo-image-picker';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '@/api/authorized';
import type { Alert } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { photoFile } from '@/photoFile';
import { showAlert } from '@/queries';
import { radius, space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';
import { useAction } from '@/useAction';

import { Button } from './Button';
import { ErrorText } from './ErrorText';
import { PhotoImage } from './PhotoImage';

const MAX_PHOTOS = 5;
const UPLOAD_TIMEOUT_MS = 60_000;
// Smaller files send faster on weak networks, and still show enough detail.
const PICKER_OPTIONS = { quality: 0.4 };

export function AlertPhotos({ alert }: { alert: Alert }) {
  const styles = useStyles();
  const { user } = useAuth();
  const { busy, error, run } = useAction();
  const [permission, askPermission] = useCameraPermissions();
  const [openId, setOpenId] = useState<number | null>(null);
  const canAdd = user?.role === 'operator' && alert.photo_ids.length < MAX_PHOTOS;

  const upload = async (uri: string) => {
    const body = new FormData();
    body.append('photo', await photoFile(uri), 'photo.jpg');
    const options = { method: 'POST', body, timeoutMs: UPLOAD_TIMEOUT_MS };
    showAlert(await api<Alert>(`/alerts/${alert.id}/photos`, options));
  };

  const takePhoto = async () => {
    const granted = permission?.granted || (await askPermission()).granted;
    if (!granted) throw new Error('Allow the camera in the phone settings to take photos.');
    const result = await launchCameraAsync(PICKER_OPTIONS);
    if (!result.canceled) await upload(result.assets[0].uri);
  };

  const choosePhoto = async () => {
    const result = await launchImageLibraryAsync(PICKER_OPTIONS);
    if (!result.canceled) await upload(result.assets[0].uri);
  };

  return (
    <View style={styles.box}>
      {alert.photo_ids.length > 0 && (
        <View style={styles.row}>
          {alert.photo_ids.map((id, index) => (
            <Pressable
              key={id}
              accessibilityLabel={`Open photo ${index + 1}`}
              accessibilityRole="button"
              onPress={() => setOpenId(id)}
            >
              <PhotoImage id={id} label={`Photo ${index + 1}`} style={styles.thumbnail} />
            </Pressable>
          ))}
        </View>
      )}
      {canAdd && (
        <View style={styles.row}>
          <Button label="Take photo" variant="outline" busy={busy} onPress={() => run(takePhoto)} />
          <Button
            label="Choose photo"
            variant="outline"
            busy={busy}
            onPress={() => run(choosePhoto)}
          />
        </View>
      )}
      <ErrorText message={error} />
      <Modal animationType="fade" onRequestClose={() => setOpenId(null)} visible={openId !== null}>
        <SafeAreaView style={styles.viewer}>
          {openId !== null && <PhotoImage id={openId} label="Photo" style={styles.photo} />}
          <Button label="Close" onPress={() => setOpenId(null)} />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  box: { gap: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: radius,
    backgroundColor: colors.background,
  },
  viewer: { flex: 1, padding: space.md, gap: space.md, backgroundColor: colors.background },
  photo: { flex: 1 },
}));

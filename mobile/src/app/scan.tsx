import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { machineFromCode } from '@/machineCode';
import { space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';

export default function ScanScreen() {
  const styles = useStyles();
  const [permission, askPermission] = useCameraPermissions();
  const [problem, setProblem] = useState(false);
  // The camera reports the same code many times a second, so open the machine only once.
  const opened = useRef(false);

  const onScan = ({ data }: { data: string }) => {
    if (opened.current) return;
    const id = machineFromCode(data);
    if (id === null) {
      setProblem(true);
      return;
    }
    opened.current = true;
    router.replace(`/machine/${id}`);
  };

  if (!permission) return null;
  if (!permission.granted) {
    return (
      <View style={styles.message}>
        <Text style={styles.text}>The camera is needed to scan machine labels.</Text>
        {permission.canAskAgain ? (
          <Button label="Allow camera" onPress={askPermission} />
        ) : (
          <Button label="Open phone settings" onPress={() => Linking.openSettings()} />
        )}
      </View>
    );
  }
  return (
    <View style={styles.fill}>
      <CameraView
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        facing="back"
        onBarcodeScanned={onScan}
        style={styles.fill}
      />
      <View accessibilityLiveRegion="polite" style={styles.message}>
        <Text style={styles.text}>
          {problem
            ? 'That is not a machine label. Try the QR code on the machine.'
            : 'Point the camera at the QR code on the machine.'}
        </Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1 },
  message: { padding: space.lg, gap: space.md, backgroundColor: colors.background },
  text: { fontSize: 16, color: colors.ink, textAlign: 'center' },
}));

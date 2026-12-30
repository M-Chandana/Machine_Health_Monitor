import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { palettes } from '@/theme';

const PHONE = { width: 390, height: 844 };
const SMALLEST_SCREEN_WITH_FRAME = 600;

const isLargeScreen = window.self === window.top && window.innerWidth >= SMALLEST_SCREEN_WITH_FRAME;

/**
 * On a computer, show the app at phone size. An inner page is used so that everything in the
 * app, including full-screen views, measures the phone and not the browser window.
 */
export function PhoneFrame({ children }: PropsWithChildren) {
  if (!isLargeScreen) return children;
  return (
    <View style={styles.page}>
      <View style={styles.phone}>
        <iframe
          allow="camera"
          src={window.location.href}
          style={{ border: 0, width: '100%', height: '100%' }}
          title="Machine Health Monitor"
        />
      </View>
      <Text style={styles.caption}>Machine Health Monitor, a React Native app</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: '#D5DDDE',
  },
  phone: {
    flexShrink: 1,
    width: PHONE.width + 20,
    height: PHONE.height + 20,
    borderWidth: 10,
    borderColor: '#14191A',
    borderRadius: 44,
    overflow: 'hidden',
    backgroundColor: palettes.light.background,
  },
  caption: { fontSize: 14, color: palettes.light.ink },
});

import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import { isDevice } from 'expo-device';
import { Platform } from 'react-native';

import { api } from '@/api/authorized';
import { getItem, removeStartingWith, setItem } from '@/offline/storage';

/** Alerts send `alertId`, maintenance reminders send `maintenanceId`. */
type PushData = Record<string, unknown>;

const TOKEN_KEY = 'pushToken';

/** Created by `eas init`. Without it no phone can register for push notifications. */
const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId;

/** Expo Go cannot receive push notifications, and creating a channel there raises an error. */
export const pushSupported =
  Platform.OS !== 'web' && isDevice && !isRunningInExpoGo() && Boolean(projectId);

// Loaded only when needed, because this module cannot start inside Expo Go.
const loadNotifications = () => import('expo-notifications');

async function requestPermission() {
  const Notifications = await loadNotifications();
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('alerts', {
      name: 'Machine alerts',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) {
    throw new Error('Notifications are blocked. Allow them in the phone settings.');
  }
}

export async function isPushEnabled() {
  return (await getItem(TOKEN_KEY)) !== null;
}

export async function enablePush() {
  await requestPermission();
  const Notifications = await loadNotifications();
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  await api('/devices', { method: 'POST', body: { push_token: token } });
  await setItem(TOKEN_KEY, token);
}

/** Stop notifications on this phone. This also works offline. */
export async function forgetPush() {
  if (!pushSupported || !(await isPushEnabled())) return;
  await removeStartingWith(TOKEN_KEY);
  await (await loadNotifications()).unregisterForNotificationsAsync();
}

export async function disablePush() {
  const token = await getItem(TOKEN_KEY);
  if (token) await api('/devices', { method: 'DELETE', body: { push_token: token } });
  await forgetPush();
}

/** Show alerts while the app is open, and report taps, including the one that opened the app. */
export async function listenForPush(onOpen: (data: PushData) => void) {
  if (!pushSupported) return () => {};
  const Notifications = await loadNotifications();
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  const last = await Notifications.getLastNotificationResponseAsync();
  if (last) {
    await Notifications.clearLastNotificationResponseAsync();
    onOpen(last.notification.request.content.data ?? {});
  }
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    void Notifications.clearLastNotificationResponseAsync();
    onOpen(response.notification.request.content.data ?? {});
  });
  return () => subscription.remove();
}

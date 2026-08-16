import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { supabase } from './supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerPushToken(userId: string) {
  if (!Device.isDevice) return { ok: false, reason: 'Push notifications require a physical device.' };

  if (Constants.appOwnership === 'expo') {
    return { ok: false, reason: 'Remote push notifications require an EAS development/TestFlight build.' };
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('bird-arrivals', {
      name: 'Bird arrivals',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return { ok: false, reason: 'Notification permission was not granted.' };

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return { ok: false, reason: 'EAS project ID is not configured.' };

  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  const { error } = await supabase.from('push_tokens').upsert(
    { user_id: userId, token, platform: Platform.OS, last_seen_at: new Date().toISOString() },
    { onConflict: 'token' }
  );
  if (error) throw error;
  return { ok: true, token };
}

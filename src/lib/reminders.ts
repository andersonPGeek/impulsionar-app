import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** Lembretes locais (F17): check-in diário e resumo semanal. Ficam só no aparelho. */
export type ReminderPrefs = { daily: boolean; hour: number; weekly: boolean };
const KEY = 'impulsionar:lembretes';
export const DEFAULT_REMINDERS: ReminderPrefs = { daily: false, hour: 19, weekly: false };

export async function loadReminders(): Promise<ReminderPrefs> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...DEFAULT_REMINDERS, ...JSON.parse(raw) } : DEFAULT_REMINDERS;
  } catch {
    return DEFAULT_REMINDERS;
  }
}

/** Aplica as preferências. Retorna false se a pessoa negou a permissão de notificações. */
export async function applyReminders(prefs: ReminderPrefs): Promise<boolean> {
  await AsyncStorage.setItem(KEY, JSON.stringify(prefs));
  if (Platform.OS === 'web') return true;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!prefs.daily && !prefs.weekly) return true;

  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('lembretes', { name: 'Lembretes', importance: Notifications.AndroidImportance.DEFAULT }); // eslint-disable-line import/namespace
  }
  if (prefs.daily) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Sua missão de hoje está esperando 🚀', body: 'Registre uma conquista ou leia o Radar e ganhe XP.' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: prefs.hour, minute: 0, channelId: 'lembretes' },
    });
  }
  if (prefs.weekly) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Seu resumo semanal chegou 📊', body: 'Veja quanto você evoluiu nesta semana.' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 2, hour: 9, minute: 0, channelId: 'lembretes' },
    });
  }
  return true;
}

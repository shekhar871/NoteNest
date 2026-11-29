import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export const REMINDER_CHANNEL_ID = 'notenest-reminders';

/**
 * Configure foreground notification behavior.
 * Suppresses the alert if the user is currently viewing the same note.
 */
export function configureNotificationHandler(getActiveNoteId) {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const targetNoteId = notification?.request?.content?.data?.noteId;
      const activeNoteId = getActiveNoteId ? getActiveNoteId() : null;
      const shouldSuppress = Boolean(targetNoteId && activeNoteId && targetNoteId === activeNoteId);

      return {
        shouldShowBanner: !shouldSuppress,
        shouldShowList: !shouldSuppress,
        shouldPlaySound: !shouldSuppress,
        shouldSetBadge: false,
      };
    },
  });
}

/**
 * Create the Android notification channel for reminders.
 */
export async function ensureNotificationChannel() {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: 'Note Reminders',
      importance: 6, // AndroidImportance.HIGH
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2563EB',
    });
  } catch {
    // Expo Go on Android may reject channel creation; safe to ignore so local notifications still work
  }
}

/**
 * Check current notification permission status.
 */
export async function checkNotificationPermission() {
  try {
    const res = await Notifications.getPermissionsAsync();
    return {
      granted: Boolean(res.granted),
      canAskAgain: res.canAskAgain !== false,
      status: res.status,
    };
  } catch {
    return { granted: false, canAskAgain: true, status: 'undetermined' };
  }
}

/**
 * Request notification permission at the moment of use.
 */
export async function requestNotificationPermission() {
  try {
    const res = await Notifications.requestPermissionsAsync();
    return {
      granted: Boolean(res.granted),
      canAskAgain: res.canAskAgain !== false,
      status: res.status,
    };
  } catch {
    return { granted: false, canAskAgain: true, status: 'denied' };
  }
}

/**
 * Schedule a local reminder notification with data { noteId }.
 */
export async function scheduleNoteReminder({ noteId, title, body, triggerDate }) {
  await ensureNotificationChannel();
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: title ? `Reminder: ${title}` : 'NoteNest Reminder',
      body: body ? body.slice(0, 120) : 'Tap to open your note.',
      data: { noteId },
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
      channelId: REMINDER_CHANNEL_ID,
    },
  });
  return notificationId;
}

/**
 * Cancel a scheduled notification safely.
 */
export async function cancelNoteReminder(notificationId) {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore if notification already fired or was cancelled
  }
}

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { openAppSettings } from '../services/media';
import {
  checkNotificationPermission,
  requestNotificationPermission,
} from '../services/notifications';

function getTomorrowAt9AM() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  return d;
}

export default function ReminderPickerOverlay({
  visible,
  currentReminderAt,
  onSelectReminder,
  onClearReminder,
  onClose,
}) {
  const { colors, spacing, radius, typography } = useTheme();
  const [step, setStep] = useState('pick'); // 'explain' | 'denied' | 'pick'
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [customMinutes, setCustomMinutes] = useState('15');
  const [customError, setCustomError] = useState('');

  useEffect(() => {
    if (!visible) return;
    let active = true;
    async function check() {
      const perm = await checkNotificationPermission();
      if (!active) return;
      if (perm.granted) {
        setStep('pick');
      } else if (!perm.canAskAgain) {
        setCanAskAgain(false);
        setStep('denied');
      } else {
        setStep('explain');
      }
    }
    check();
    return () => {
      active = false;
    };
  }, [visible]);

  if (!visible) return null;

  const handleRequestPermission = async () => {
    const perm = await requestNotificationPermission();
    if (perm.granted) {
      setStep('pick');
      return;
    }
    setCanAskAgain(perm.canAskAgain);
    setStep('denied');
  };

  const handleQuickOption = (minutesFromNow, exactDate = null) => {
    const target = exactDate || new Date(Date.now() + minutesFromNow * 60 * 1000);
    onSelectReminder(target);
    onClose();
  };

  const handleCustomSubmit = () => {
    const mins = parseInt(customMinutes.trim(), 10);
    if (!Number.isFinite(mins) || mins < 1 || mins > 43200) {
      setCustomError('Enter a number of minutes between 1 and 43200.');
      return;
    }
    setCustomError('');
    handleQuickOption(mins);
  };

  return (
    <View style={styles.backdrop}>
      <Pressable style={styles.backdropTap} onPress={onClose} />
      <View
        style={[
          styles.sheet,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            padding: spacing.lg,
          },
        ]}
      >
        {step === 'explain' && (
          <View style={{ gap: spacing.md }}>
            <Text style={[typography.heading, { color: colors.text }]}>
              Notification Permission
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              NoteNest uses local notifications to remind you about this note at your chosen time.
            </Text>
            <View style={[styles.rowButtons, { gap: spacing.sm }]}>
              <Pressable
                onPress={handleRequestPermission}
                style={({ pressed }) => [
                  styles.flexBtn,
                  {
                    backgroundColor: colors.primary,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[typography.body, { color: colors.primaryText, fontWeight: '600' }]}>
                  Allow Reminders
                </Text>
              </Pressable>
              <Pressable
                onPress={onClose}
                style={({ pressed }) => [
                  styles.flexBtn,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                  Cancel
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {step === 'denied' && (
          <View style={{ gap: spacing.md }}>
            <Text style={[typography.heading, { color: colors.danger }]}>
              Notifications Disabled
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {canAskAgain
                ? 'Notification permission was denied. Grant permission to schedule note reminders.'
                : 'Notification permission is disabled in system settings. Open Settings to enable it.'}
            </Text>
            <View style={[styles.rowButtons, { gap: spacing.sm }]}>
              {canAskAgain ? (
                <Pressable
                  onPress={handleRequestPermission}
                  style={({ pressed }) => [
                    styles.flexBtn,
                    {
                      backgroundColor: colors.primary,
                      borderRadius: radius.md,
                      padding: spacing.md,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text style={[typography.body, { color: colors.primaryText, fontWeight: '600' }]}>
                    Try Again
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={openAppSettings}
                  style={({ pressed }) => [
                    styles.flexBtn,
                    {
                      backgroundColor: colors.primary,
                      borderRadius: radius.md,
                      padding: spacing.md,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text style={[typography.body, { color: colors.primaryText, fontWeight: '600' }]}>
                    Open Settings
                  </Text>
                </Pressable>
              )}
              <Pressable
                onPress={onClose}
                style={({ pressed }) => [
                  styles.flexBtn,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                  Cancel
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {step === 'pick' && (
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.heading, { color: colors.text, marginBottom: spacing.xs }]}>
              Remind Me
            </Text>

            <Pressable
              onPress={() => handleQuickOption(1)}
              style={({ pressed }) => [
                styles.optionBtn,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                In 1 minute
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleQuickOption(60)}
              style={({ pressed }) => [
                styles.optionBtn,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                In 1 hour
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleQuickOption(0, getTomorrowAt9AM())}
              style={({ pressed }) => [
                styles.optionBtn,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                Tomorrow 9:00 AM
              </Text>
            </Pressable>

            <View
              style={[
                styles.customBox,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  marginTop: spacing.xs,
                },
              ]}
            >
              <Text style={[typography.caption, { color: colors.textMuted, marginBottom: spacing.xs }]}>
                Custom (minutes from now)
              </Text>
              <View style={[styles.customRow, { gap: spacing.sm }]}>
                <TextInput
                  value={customMinutes}
                  onChangeText={(val) => {
                    setCustomMinutes(val);
                    if (customError) setCustomError('');
                  }}
                  keyboardType="number-pad"
                  placeholder="15"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.customInput,
                    typography.body,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.text,
                      borderRadius: radius.sm,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.xs,
                    },
                  ]}
                />
                <Pressable
                  onPress={handleCustomSubmit}
                  style={({ pressed }) => [
                    styles.customSetBtn,
                    {
                      backgroundColor: colors.primary,
                      borderRadius: radius.sm,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text style={[typography.caption, { color: colors.primaryText, fontWeight: '700' }]}>
                    Set Custom
                  </Text>
                </Pressable>
              </View>
              {Boolean(customError) && (
                <Text style={[typography.caption, { color: colors.danger, marginTop: spacing.xs }]}>
                  {customError}
                </Text>
              )}
            </View>

            {Boolean(currentReminderAt) && (
              <Pressable
                onPress={() => {
                  onClearReminder();
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.optionBtn,
                  {
                    backgroundColor: colors.dangerBg,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[typography.body, { color: colors.danger, fontWeight: '600' }]}>
                  Remove Reminder
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.optionBtn,
                {
                  backgroundColor: colors.background,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[typography.body, { color: colors.textMuted, fontWeight: '600' }]}>
                Cancel
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    borderTopWidth: 1,
  },
  rowButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  flexBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 100,
  },
  optionBtn: {
    alignItems: 'center',
  },
  customBox: {
    borderWidth: 1,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  customInput: {
    flex: 1,
    borderWidth: 1,
  },
  customSetBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

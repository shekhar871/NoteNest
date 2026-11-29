import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import {
  checkMediaPermission,
  launchMediaPicker,
  openAppSettings,
  persistImageUri,
  requestMediaPermission,
} from '../services/media';

export default function PhotoAttachOverlay({ visible, onAttach, onClose }) {
  const { colors, spacing, radius, typography } = useTheme();
  const [step, setStep] = useState('choose'); // 'choose' | 'explain' | 'denied' | 'preview'
  const [source, setSource] = useState('camera');
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [previewUri, setPreviewUri] = useState(null);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState('');

  if (!visible) return null;

  const resetAndClose = () => {
    setStep('choose');
    setPreviewUri(null);
    setErrorText('');
    setBusy(false);
    onClose();
  };

  const openPickerForSource = async (chosenSource) => {
    setBusy(true);
    setErrorText('');
    const result = await launchMediaPicker(chosenSource);
    setBusy(false);
    if (result.error) {
      setErrorText(result.error);
      setStep('choose');
      return;
    }
    if (!result.canceled && result.uri) {
      setPreviewUri(result.uri);
      setStep('preview');
    }
  };

  const handleSelectSource = async (chosenSource) => {
    setSource(chosenSource);
    setErrorText('');
    const perm = await checkMediaPermission(chosenSource);
    if (perm.granted) {
      await openPickerForSource(chosenSource);
      return;
    }
    if (!perm.canAskAgain) {
      setCanAskAgain(false);
      setStep('denied');
      return;
    }
    setStep('explain');
  };

  const handleExplainContinue = async () => {
    const perm = await requestMediaPermission(source);
    if (perm.granted) {
      await openPickerForSource(source);
      return;
    }
    setCanAskAgain(perm.canAskAgain);
    setStep('denied');
  };

  const handleUsePhoto = async () => {
    if (!previewUri) return;
    setBusy(true);
    setErrorText('');
    try {
      const persistedUri = await persistImageUri(previewUri);
      resetAndClose();
      onAttach(persistedUri);
    } catch {
      setBusy(false);
      setErrorText('Could not save photo to app storage. Please try again.');
    }
  };

  const sourceLabel = source === 'camera' ? 'Camera' : 'Photo Library';

  return (
    <View style={styles.backdrop}>
      <Pressable style={styles.backdropTap} onPress={resetAndClose} />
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
        {Boolean(errorText) && (
          <View
            style={[
              styles.errorBox,
              {
                backgroundColor: colors.dangerBg,
                borderRadius: radius.sm,
                padding: spacing.sm,
                marginBottom: spacing.md,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.danger }]}>{errorText}</Text>
          </View>
        )}

        {busy && (
          <View style={[styles.busyRow, { marginBottom: spacing.md, gap: spacing.sm }]}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[typography.body, { color: colors.textSecondary }]}>Working...</Text>
          </View>
        )}

        {step === 'choose' && (
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.heading, { color: colors.text, marginBottom: spacing.xs }]}>
              Attach Photo
            </Text>

            <Pressable
              onPress={() => handleSelectSource('camera')}
              style={({ pressed }) => [
                styles.sheetButton,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                Take Photo
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleSelectSource('gallery')}
              style={({ pressed }) => [
                styles.sheetButton,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                Choose from Gallery
              </Text>
            </Pressable>

            <Pressable
              onPress={resetAndClose}
              style={({ pressed }) => [
                styles.sheetButton,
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

        {step === 'explain' && (
          <View style={{ gap: spacing.md }}>
            <Text style={[typography.heading, { color: colors.text }]}>
              {sourceLabel} Access Needed
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {source === 'camera'
                ? 'NoteNest uses your camera only when you choose to take a photo for a note.'
                : 'NoteNest accesses your photo library only to let you attach an image to your note.'}
            </Text>
            <View style={[styles.rowButtons, { gap: spacing.sm }]}>
              <Pressable
                onPress={handleExplainContinue}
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
                  Continue
                </Text>
              </Pressable>
              <Pressable
                onPress={resetAndClose}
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
              {sourceLabel} Permission Denied
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {canAskAgain
                ? `${sourceLabel} permission is required to attach a photo. You can grant it now or cancel.`
                : `${sourceLabel} access was permanently denied. Open Settings to enable permission for NoteNest.`}
            </Text>
            <View style={[styles.rowButtons, { gap: spacing.sm }]}>
              {canAskAgain ? (
                <Pressable
                  onPress={handleExplainContinue}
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
                onPress={resetAndClose}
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

        {step === 'preview' && Boolean(previewUri) && (
          <View style={{ gap: spacing.md }}>
            <Text style={[typography.heading, { color: colors.text }]}>Preview Photo</Text>
            <Image
              source={{ uri: previewUri }}
              style={[styles.previewImage, { borderRadius: radius.md }]}
              resizeMode="cover"
            />
            <View style={[styles.rowButtons, { gap: spacing.sm }]}>
              <Pressable
                onPress={handleUsePhoto}
                disabled={busy}
                style={({ pressed }) => [
                  styles.flexBtn,
                  {
                    backgroundColor: colors.primary,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    opacity: pressed || busy ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[typography.body, { color: colors.primaryText, fontWeight: '600' }]}>
                  Use Photo
                </Text>
              </Pressable>
              <Pressable
                onPress={() => openPickerForSource(source)}
                disabled={busy}
                style={({ pressed }) => [
                  styles.flexBtn,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    opacity: pressed || busy ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                  Retake
                </Text>
              </Pressable>
              <Pressable
                onPress={resetAndClose}
                disabled={busy}
                style={({ pressed }) => [
                  styles.flexBtn,
                  {
                    backgroundColor: colors.background,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    opacity: pressed || busy ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[typography.body, { color: colors.textMuted, fontWeight: '600' }]}>
                  Cancel
                </Text>
              </Pressable>
            </View>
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
  errorBox: {},
  busyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sheetButton: {
    alignItems: 'center',
  },
  rowButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  flexBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 90,
  },
  previewImage: {
    width: '100%',
    height: 220,
  },
});

import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { Linking } from 'react-native';

export const MEDIA_DIR_NAME = 'notenest-media';

function getMediaDir() {
  return `${FileSystem.documentDirectory}${MEDIA_DIR_NAME}/`;
}

/**
 * Check current permission status for 'camera' or 'gallery'.
 */
export async function checkMediaPermission(source) {
  try {
    const res =
      source === 'camera'
        ? await ImagePicker.getCameraPermissionsAsync()
        : await ImagePicker.getMediaLibraryPermissionsAsync();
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
 * Request permission for 'camera' or 'gallery' at the moment of use.
 */
export async function requestMediaPermission(source) {
  try {
    const res =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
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
 * Launch camera or gallery and return { canceled, uri, error }.
 */
export async function launchMediaPicker(source) {
  try {
    const options = {
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: false,
    };
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return { canceled: true, uri: null, error: null };
    }
    return {
      canceled: false,
      uri: result.assets[0].uri,
      error: null,
    };
  } catch (err) {
    return {
      canceled: true,
      uri: null,
      error: err?.message || 'Unable to open media picker.',
    };
  }
}

/**
 * Copy a temporary image URI into the app's persistent document directory.
 */
export async function persistImageUri(tempUri) {
  if (!tempUri) return null;
  const mediaDir = getMediaDir();
  await FileSystem.makeDirectoryAsync(mediaDir, { intermediates: true });

  const cleanUri = tempUri.split('?')[0];
  const extMatch = cleanUri.match(/\.([a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
  const filename = `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.${ext}`;
  const destUri = `${mediaDir}${filename}`;

  await FileSystem.copyAsync({
    from: tempUri,
    to: destUri,
  });
  return destUri;
}

/**
 * Safely delete a persisted image file if it lives inside our media directory.
 */
export async function deletePersistedImage(uri) {
  if (!uri || !uri.includes(MEDIA_DIR_NAME)) return;
  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists) {
      await FileSystem.deleteAsync(uri, { idempotent: true });
    }
  } catch {
    // Ignore cleanup errors
  }
}

/**
 * Open OS app settings so the user can grant permanently denied permissions.
 */
export async function openAppSettings() {
  try {
    await Linking.openSettings();
  } catch {
    // Ignore if settings cannot be opened on simulator
  }
}

import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef } from 'react';
import { useNotes } from '../hooks/NotesContext';
import { useTheme } from '../hooks/useTheme';
import DiscoverScreen from '../screens/DiscoverScreen';
import {
  configureNotificationHandler,
  ensureNotificationChannel,
} from '../services/notifications';
import { getNavigationTheme } from '../theme';
import NotesStack from './NotesStack';
import { navigationRef } from './navigationRef';

const Tab = createBottomTabNavigator();

export default function AppNavigator() {
  const { isDark, colors } = useTheme();
  const { getActiveViewingNoteId } = useNotes();
  const navTheme = getNavigationTheme(isDark);
  const pendingNoteIdRef = useRef(null);

  const navigateToNoteDetail = useCallback((noteId) => {
    if (!noteId) return;
    if (navigationRef.isReady()) {
      navigationRef.navigate('Notes', {
        screen: 'NoteDetail',
        params: { noteId },
      });
    } else {
      pendingNoteIdRef.current = noteId;
    }
  }, []);

  useEffect(() => {
    configureNotificationHandler(getActiveViewingNoteId);
    ensureNotificationChannel();

    // Cold-start notification tap
    Notifications.getLastNotificationResponseAsync().then((response) => {
      const noteId = response?.notification?.request?.content?.data?.noteId;
      if (noteId) {
        navigateToNoteDetail(noteId);
      }
    });

    // Warm-start / foreground notification tap
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const noteId = response?.notification?.request?.content?.data?.noteId;
      if (noteId) {
        navigateToNoteDetail(noteId);
      }
    });

    return () => sub.remove();
  }, [getActiveViewingNoteId, navigateToNoteDetail]);

  const handleNavReady = () => {
    if (pendingNoteIdRef.current) {
      const id = pendingNoteIdRef.current;
      pendingNoteIdRef.current = null;
      navigateToNoteDetail(id);
    }
  };

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme} onReady={handleNavReady}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: colors.background },
          headerShadowVisible: false,
          headerTintColor: colors.text,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
          },
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarIcon: ({ focused, color, size }) => {
            const iconName =
              route.name === 'Notes'
                ? focused
                  ? 'document-text'
                  : 'document-text-outline'
                : focused
                  ? 'compass'
                  : 'compass-outline';
            return <Ionicons name={iconName} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen
          name="Notes"
          component={NotesStack}
          options={{ headerShown: false, title: 'Notes' }}
        />
        <Tab.Screen
          name="Discover"
          component={DiscoverScreen}
          options={{ title: 'Discover' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

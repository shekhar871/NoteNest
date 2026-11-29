import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '../hooks/useTheme';
import DiscoverScreen from '../screens/DiscoverScreen';
import { getNavigationTheme } from '../theme';
import NotesStack from './NotesStack';
import { navigationRef } from './navigationRef';

const Tab = createBottomTabNavigator();

export default function AppNavigator() {
  const { isDark, colors } = useTheme();
  const navTheme = getNavigationTheme(isDark);

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
          },
          tabBarActiveTintColor: colors.primary,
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

import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../hooks/useTheme';
import NoteDetailScreen from '../screens/NoteDetailScreen';
import NoteEditorScreen from '../screens/NoteEditorScreen';
import NotesListScreen from '../screens/NotesListScreen';

const Stack = createNativeStackNavigator();

export default function NotesStack() {
  const { colors } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen
        name="NotesList"
        component={NotesListScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="NoteDetail"
        component={NoteDetailScreen}
        options={{ title: 'Note' }}
      />
      <Stack.Screen
        name="NoteEditor"
        component={NoteEditorScreen}
        options={({ route }) => ({
          title: route?.params?.noteId ? 'Edit Note' : 'New Note',
          presentation: 'modal',
        })}
      />
    </Stack.Navigator>
  );
}

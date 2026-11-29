import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NotesProvider } from './src/hooks/NotesContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <NotesProvider>
        <AppNavigator />
      </NotesProvider>
    </SafeAreaProvider>
  );
}

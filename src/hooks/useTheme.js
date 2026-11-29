import { useColorScheme } from 'react-native';
import { darkColors, lightColors, radius, spacing, typography } from '../theme';

/**
 * Returns active theme tokens based on the OS color scheme.
 */
export function useTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return {
    isDark,
    colors: isDark ? darkColors : lightColors,
    spacing,
    radius,
    typography,
  };
}

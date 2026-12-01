import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AnalysisProvider } from '@/state/AnalysisContext';
import { colors } from '@/theme';

export default function RootLayout() {
  return (
    <AnalysisProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'LoveApp' }} />
        <Stack.Screen name="features" options={{ title: 'Your connection' }} />
        <Stack.Screen name="result" options={{ title: 'The reveal', headerBackVisible: false }} />
      </Stack>
    </AnalysisProvider>
  );
}

import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { MobileAuthProvider } from '@/hooks/useAuth';
import { CartProvider } from '@/hooks/useCart';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  anchor: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return <RootLayoutNav />;
}

function BackButton() {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(tabs)/catalog');
        }
      }}
      style={{ paddingHorizontal: 10, paddingVertical: 4 }}
    >
      <Text style={{ fontSize: 16, fontWeight: '700', color: '#0f172a' }}>← Back</Text>
    </Pressable>
  );
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  return (
    <MobileAuthProvider>
      <CartProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: '#ffffff' },
              headerTintColor: '#0f172a',
              headerTitleStyle: { fontWeight: '700' },
              headerLeft: () => <BackButton />,
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false, headerLeft: undefined }} />
            <Stack.Screen name="auth" options={{ title: 'Account Access' }} />
            <Stack.Screen name="product/[id]" options={{ title: 'Purifier Details' }} />
            <Stack.Screen name="checkout" options={{ title: 'Checkout' }} />
            <Stack.Screen name="orders" options={{ title: 'My Orders' }} />
            <Stack.Screen name="dealer" options={{ title: 'Dealer Portal' }} />
            <Stack.Screen name="addresses" options={{ title: 'Saved Addresses' }} />
            <Stack.Screen name="services" options={{ title: 'Service Booking' }} />
            <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
            <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
          </Stack>
        </ThemeProvider>
      </CartProvider>
    </MobileAuthProvider>
  );
}

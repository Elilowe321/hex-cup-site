import '../global.css';

import { ArchivoBlack_400Regular } from '@expo-google-fonts/archivo-black';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { LilitaOne_400Regular } from '@expo-google-fonts/lilita-one';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { useFonts } from 'expo-font';
import { Slot } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { loadShop } from '@/lib/shop';
import { AccountProvider } from '@/state/account';
import { CartProvider } from '@/state/cart';
import { LookProvider } from '@/state/look';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    SpaceGrotesk_700Bold,
    ArchivoBlack_400Regular,
    LilitaOne_400Regular,
  });

  // The colors, attachments, charms and prices all come from the server,
  // so no page is shown until they have arrived.
  const [shop, setShop] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    loadShop()
      .then(() => !cancelled && setShop('ready'))
      .catch(() => !cancelled && setShop('failed'));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (!fontsLoaded && !fontError) return null;
  if (shop === 'loading') return null;
  if (shop === 'failed') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16, backgroundColor: '#F3F5F7' }}>
        <Text accessibilityRole="header" style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 26, color: '#14181D', textAlign: 'center' }}>
          The shop did not load
        </Text>
        <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 23, color: '#4A5560', textAlign: 'center', maxWidth: 420 }}>
          We could not reach the shop just now. Check your connection and try again.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setShop('loading');
            setAttempt((n) => n + 1);
          }}
          style={{ minHeight: 48, paddingHorizontal: 24, borderRadius: 12, backgroundColor: '#14181D', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 16, color: '#FFFFFF' }}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <LookProvider>
      <AccountProvider>
        <CartProvider>
          <Slot />
        </CartProvider>
      </AccountProvider>
    </LookProvider>
  );
}

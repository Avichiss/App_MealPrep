import { AuthProvider, useAuth } from "@/context/AuthContext";
import { subscribeToNotificationRouting } from "@/lib/notificationService";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { mealPrepTheme } from "@/constants/mealPrepTheme";

if (Platform.OS !== "web") {
  SplashScreen.setOptions({ duration: 450, fade: true });
}

function StartupSplash() {
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [logoScale] = useState(() => new Animated.Value(0.72));
  const [brandOpacity] = useState(() => new Animated.Value(0));
  const [brandOffset] = useState(() => new Animated.Value(10));

  useEffect(() => {
    const logoAnimation = Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          bounciness: 8,
          speed: 14,
          useNativeDriver: true,
        }),
      ]),
      Animated.loop(
        Animated.sequence([
          Animated.timing(logoScale, {
            toValue: 1.04,
            duration: 750,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(logoScale, {
            toValue: 1,
            duration: 750,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ),
    ]);
    const brandAnimation = Animated.parallel([
      Animated.timing(brandOpacity, {
        toValue: 1,
        duration: 450,
        delay: 120,
        useNativeDriver: true,
      }),
      Animated.timing(brandOffset, {
        toValue: 0,
        duration: 450,
        delay: 120,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    logoAnimation.start();
    brandAnimation.start();

    return () => {
      logoAnimation.stop();
      brandAnimation.stop();
    };
  }, [brandOffset, brandOpacity, logoOpacity, logoScale]);

  return (
    <View style={styles.loadingContainer}>
      <Animated.View
        style={[
          styles.logoMark,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
      >
        <Ionicons name="restaurant" size={40} color={mealPrepTheme.primary} />
      </Animated.View>

      <Animated.View
        style={[
          styles.brandCopy,
          {
            opacity: brandOpacity,
            transform: [{ translateY: brandOffset }],
          },
        ]}
      >
        <Text style={styles.brandName}>mealprepHQ</Text>
        <Text style={styles.brandTagline}>Rencanakan menu, siapkan bekal.</Text>
      </Animated.View>

      <View style={styles.loadingStatus}>
        <ActivityIndicator size="small" color={mealPrepTheme.accent} />
        <Text style={styles.loadingText}>Menyiapkan dapurmu...</Text>
      </View>
    </View>
  );
}

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [minimumSplashTimePassed, setMinimumSplashTimePassed] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setMinimumSplashTimePassed(true), 950);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!session && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (session && inAuthGroup) {
      router.replace("/(app)");
    }
  }, [session, segments, isLoading, router]);

  useEffect(() => {
    let disposed = false;
    let unsubscribe: (() => void) | undefined;

    subscribeToNotificationRouting(router)
      .then((cleanup) => {
        if (disposed) cleanup();
        else unsubscribe = cleanup;
      })
      .catch((error) => {
        console.warn("Notification routing tidak tersedia:", error);
      });

    return () => {
      disposed = true;
      unsubscribe?.();
    };
  }, [router]);

  return (
    <View style={styles.rootContainer}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
      </Stack>
      {(isLoading || !minimumSplashTimePassed) && <StartupSplash />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: mealPrepTheme.primaryDark,
    padding: 28,
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
  },
  logoMark: {
    width: 86,
    height: 86,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 28,
    backgroundColor: mealPrepTheme.surface,
    marginBottom: 18,
    elevation: 8,
    shadowColor: mealPrepTheme.primaryDark,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
  },
  brandCopy: {
    alignItems: "center",
  },
  brandName: {
    color: mealPrepTheme.surface,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  brandTagline: {
    color: mealPrepTheme.primaryLight,
    fontSize: 13,
    marginTop: 5,
  },
  loadingStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 30,
  },
  loadingText: {
    color: mealPrepTheme.primaryLight,
    fontSize: 12,
  },
});

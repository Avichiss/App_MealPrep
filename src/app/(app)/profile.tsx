import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth } from "@/context/AuthContext";
import { mealPrepTheme } from "@/constants/mealPrepTheme";
import { supabase } from "@/lib/supabase";

export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const displayName =
    (user?.user_metadata?.callsign as string | undefined) ||
    user?.email?.split("@")[0] ||
    "Chef";
  const initial = displayName.trim().charAt(0).toUpperCase() || "M";

  async function signOut() {
    setSigningOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      Alert.alert(
        "Gagal keluar",
        error instanceof Error ? error.message : "Terjadi kesalahan.",
      );
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>AKUN SAYA</Text>
      <Text style={styles.title}>Profil</Text>
      <Text style={styles.subtitle}>
        Atur akun dan preferensi meal prep-mu.
      </Text>

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.profileCopy}>
          <Text style={styles.displayName}>{displayName}</Text>
          <Text style={styles.email} numberOfLines={1}>
            {user?.email ?? "Akun mealprepHQ"}
          </Text>
        </View>
        <Ionicons
          name="checkmark-circle"
          size={22}
          color={mealPrepTheme.accent}
        />
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Pengaturan & aktivitas</Text>
      </View>
      <View style={styles.menuCard}>
        <ProfileAction
          icon="calendar-outline"
          title="Jadwal meal prep"
          subtitle="Atur waktu masak di kalender"
          onPress={() => router.push("/(app)/calendar")}
        />
        <ProfileAction
          icon="notifications-outline"
          title="Pengingat masakan"
          subtitle="Kelola pengingat resep"
          onPress={() => router.push("/(app)/notifications")}
        />
        <ProfileAction
          icon="phone-portrait-outline"
          title="Notifikasi perangkat"
          subtitle="Periksa pengaturan notifikasi"
          onPress={() => router.push("/(app)/push")}
        />
        <ProfileAction
          icon="information-circle-outline"
          title="Tentang mealprepHQ"
          subtitle="Informasi aplikasi"
          onPress={() => router.push("/(app)/about")}
          last
        />
      </View>

      <Pressable
        accessibilityRole="button"
        style={[styles.signOutButton, signingOut && styles.disabledButton]}
        onPress={signOut}
        disabled={signingOut}
      >
        {signingOut ? (
          <ActivityIndicator color={mealPrepTheme.danger} />
        ) : (
          <>
            <Ionicons
              name="log-out-outline"
              size={18}
              color={mealPrepTheme.danger}
            />
            <Text style={styles.signOutText}>Keluar dari akun</Text>
          </>
        )}
      </Pressable>
      <Text style={styles.footer}>mealprepHQ · Rencanakan menu, siapkan bekal.</Text>
    </ScrollView>
  );
}

function ProfileAction({
  icon,
  title,
  subtitle,
  onPress,
  last = false,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  subtitle: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable style={styles.action} onPress={onPress}>
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={19} color={mealPrepTheme.primary} />
      </View>
      <View style={[styles.actionCopy, !last && styles.actionDivider]}>
        <View style={styles.actionText}>
          <Text style={styles.actionTitle}>{title}</Text>
          <Text style={styles.actionSubtitle}>{subtitle}</Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={17}
          color={mealPrepTheme.muted}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 30,
    backgroundColor: mealPrepTheme.background,
  },
  eyebrow: {
    color: mealPrepTheme.primary,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  title: {
    color: mealPrepTheme.text,
    fontSize: 27,
    fontWeight: "800",
    marginTop: 5,
  },
  subtitle: {
    color: mealPrepTheme.muted,
    fontSize: 12,
    marginTop: 4,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    borderRadius: 20,
    backgroundColor: mealPrepTheme.primaryDark,
    marginTop: 22,
    marginBottom: 28,
    padding: 17,
  },
  avatar: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    backgroundColor: mealPrepTheme.surface,
  },
  avatarText: {
    color: mealPrepTheme.primary,
    fontSize: 22,
    fontWeight: "800",
  },
  profileCopy: {
    flex: 1,
  },
  displayName: {
    color: mealPrepTheme.surface,
    fontSize: 15,
    fontWeight: "800",
  },
  email: {
    color: mealPrepTheme.primaryLight,
    fontSize: 11,
    marginTop: 4,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    color: mealPrepTheme.text,
    fontSize: 16,
    fontWeight: "800",
  },
  menuCard: {
    overflow: "hidden",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
  },
  action: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingLeft: 13,
  },
  actionIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  actionCopy: {
    minHeight: 72,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingRight: 14,
  },
  actionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: mealPrepTheme.border,
  },
  actionText: {
    gap: 3,
  },
  actionTitle: {
    color: mealPrepTheme.text,
    fontSize: 13,
    fontWeight: "700",
  },
  actionSubtitle: {
    color: mealPrepTheme.muted,
    fontSize: 10,
  },
  signOutButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    borderRadius: 14,
    backgroundColor: mealPrepTheme.surface,
    marginTop: 18,
  },
  signOutText: {
    color: mealPrepTheme.danger,
    fontSize: 12,
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.6,
  },
  footer: {
    color: mealPrepTheme.muted,
    fontSize: 10,
    textAlign: "center",
    marginTop: 24,
  },
});

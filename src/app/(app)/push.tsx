import { mealPrepTheme } from "@/constants/mealPrepTheme";
import { useAuth } from "@/context/AuthContext";
import { registerForPushNotificationsAsync } from "@/lib/notificationService";
import { supabase } from "@/lib/supabase";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

type RegistrationStatus = "idle" | "loading" | "success" | "error";

const DEFAULT_REMINDER_TIME = "19:00";
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export default function PushScreen() {
  const { user } = useAuth();
  const userId = user?.id;
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<RegistrationStatus>("idle");
  const [statusMessage, setStatusMessage] = useState(
    "Atur pengingat harian dan aktifkan untuk mendaftarkan perangkat.",
  );
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState(DEFAULT_REMINDER_TIME);
  const [loadingReminder, setLoadingReminder] = useState(true);
  const [savingReminder, setSavingReminder] = useState(false);

  useEffect(() => {
    let isActive = true;

    const loadReminderSettings = async () => {
      if (!userId) {
        setLoadingReminder(false);
        return;
      }

      setLoadingReminder(true);
      try {
        const { data, error } = await supabase
          .from("push_reminder_settings")
          .select("enabled, reminder_time")
          .eq("user_id", userId)
          .maybeSingle();

        if (error) throw error;
        if (!isActive) return;

        if (data) {
          setReminderEnabled(data.enabled);
          setReminderTime(data.reminder_time.slice(0, 5));
          setStatusMessage(
            data.enabled
              ? `Pengingat harian aktif pukul ${data.reminder_time.slice(0, 5)}.`
              : "Pengingat harian belum aktif.",
          );
        }
      } catch (error) {
        if (isActive) {
          setStatus("error");
          setStatusMessage(
            error instanceof Error
              ? error.message
              : "Gagal memuat pengaturan pengingat.",
          );
        }
      } finally {
        if (isActive) setLoadingReminder(false);
      }
    };

    void loadReminderSettings();
    return () => {
      isActive = false;
    };
  }, [userId]);

  const saveDeviceToken = async (): Promise<string> => {
    if (!userId) throw new Error("Silakan masuk sebelum mendaftarkan perangkat.");

    const result = await registerForPushNotificationsAsync();
    if (!result) throw new Error("Token push perangkat tidak tersedia.");

    const { error } = await supabase.from("push_reminder_devices").upsert(
      {
        user_id: userId,
        expo_push_token: result,
      },
      { onConflict: "user_id,expo_push_token" },
    );

    if (error) throw error;
    setToken(result);
    return result;
  };

  const persistReminderSettings = async (
    enabled: boolean,
    time: string,
  ): Promise<void> => {
    if (!userId) throw new Error("Silakan masuk untuk menyimpan pengingat.");

    const { error } = await supabase.from("push_reminder_settings").upsert(
      {
        user_id: userId,
        enabled,
        reminder_time: `${time}:00`,
        time_zone:
          Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta",
      },
      { onConflict: "user_id" },
    );

    if (error) throw error;
  };

  const register = async () => {
    setStatus("loading");
    setStatusMessage("Meminta izin dan menyimpan token perangkat...");
    try {
      await saveDeviceToken();
      setStatus("success");
      setStatusMessage("Token perangkat berhasil disimpan ke Supabase.");
    } catch (error) {
      setStatus("error");
      setStatusMessage(
        error instanceof Error ? error.message : "Terjadi kesalahan.",
      );
    }
  };

  const handleToggleReminder = async (enabled: boolean) => {
    if (!TIME_PATTERN.test(reminderTime)) {
      Alert.alert("Format jam tidak valid", "Gunakan format 24 jam, misalnya 19:00.");
      return;
    }

    setSavingReminder(true);
    try {
      if (enabled) await saveDeviceToken();
      await persistReminderSettings(enabled, reminderTime);
      setReminderEnabled(enabled);
      setStatus("success");
      setStatusMessage(
        enabled
          ? `Pengingat harian aktif pukul ${reminderTime}.`
          : "Pengingat harian berhasil dinonaktifkan.",
      );
    } catch (error) {
      setStatus("error");
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Gagal menyimpan pengaturan pengingat.",
      );
      Alert.alert(
        "Pengaturan gagal disimpan",
        error instanceof Error ? error.message : "Silakan coba lagi.",
      );
    } finally {
      setSavingReminder(false);
    }
  };

  const saveReminderTime = async () => {
    if (!TIME_PATTERN.test(reminderTime)) {
      Alert.alert("Format jam tidak valid", "Gunakan format 24 jam, misalnya 19:00.");
      return;
    }

    setSavingReminder(true);
    try {
      await persistReminderSettings(reminderEnabled, reminderTime);
      setStatus("success");
      setStatusMessage(
        reminderEnabled
          ? `Pengingat harian aktif pukul ${reminderTime}.`
          : `Jam pengingat disimpan: ${reminderTime}.`,
      );
      Alert.alert("Tersimpan", `Pengingat harian disetel pukul ${reminderTime}.`);
    } catch (error) {
      setStatus("error");
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Gagal menyimpan jam pengingat.",
      );
      Alert.alert(
        "Jam gagal disimpan",
        error instanceof Error ? error.message : "Silakan coba lagi.",
      );
    } finally {
      setSavingReminder(false);
    }
  };

  const copy = async () => {
    if (!token) return;
    try {
      await Clipboard.setStringAsync(token);
      Alert.alert("Tersalin", "Expo Push Token disalin ke clipboard.");
    } catch (error) {
      Alert.alert(
        "Gagal menyalin token",
        error instanceof Error ? error.message : "Coba lagi.",
      );
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <View style={styles.heroTopRow}>
          <View style={styles.heroIcon}>
            <Ionicons
              name="paper-plane-outline"
              size={23}
              color={mealPrepTheme.primaryDark}
            />
          </View>
          <View style={styles.heroBadge}>
            <View style={styles.heroBadgeDot} />
            <Text style={styles.heroBadgeText}>REMOTE PUSH</Text>
          </View>
        </View>
        <Text style={styles.eyebrow}>NOTIFIKASI PERANGKAT</Text>
        <Text style={styles.heroTitle}>Hubungkan perangkatmu</Text>
        <Text style={styles.heroDescription}>
          Daftarkan perangkat untuk mendapatkan Expo Push Token dan mencoba
          notifikasi jarak jauh.
        </Text>
      </View>

      <View style={styles.statusCard}>
        <View
          style={[
            styles.statusIcon,
            status === "success" && styles.statusIconSuccess,
            status === "error" && styles.statusIconError,
          ]}
        >
          {status === "loading" ? (
            <ActivityIndicator color={mealPrepTheme.primary} />
          ) : (
            <Ionicons
              name={
                status === "success"
                  ? "checkmark-circle"
                  : status === "error"
                    ? "alert-circle"
                    : "notifications-outline"
              }
              size={21}
              color={
                status === "error"
                  ? mealPrepTheme.danger
                  : mealPrepTheme.primary
              }
            />
          )}
        </View>
        <View style={styles.statusCopy}>
          <Text style={styles.statusLabel}>
            {status === "success"
              ? "BERHASIL"
              : status === "error"
                ? "PERLU TINDAKAN"
                : status === "loading"
                  ? "SEDANG MENDAFTARKAN"
                  : "STATUS PENGINGAT"}
          </Text>
          <Text style={styles.statusMessage}>{statusMessage}</Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={status === "loading" || loadingReminder || savingReminder}
        style={[
          styles.registerButton,
          (status === "loading" || loadingReminder || savingReminder) &&
            styles.buttonDisabled,
        ]}
        onPress={register}
      >
        {status === "loading" || savingReminder ? (
          <ActivityIndicator color={mealPrepTheme.surface} />
        ) : (
          <Ionicons
            name="phone-portrait-outline"
            size={19}
            color={mealPrepTheme.surface}
          />
        )}
        <Text style={styles.registerButtonText}>
          {status === "loading"
            ? "Mendaftarkan perangkat..."
            : savingReminder
              ? "Menyimpan pengingat..."
            : token
              ? "Perbarui token perangkat"
              : "Daftarkan perangkat"}
        </Text>
      </Pressable>

      <View style={styles.reminderCard}>
        <View style={styles.reminderHeader}>
          <View style={styles.reminderCopy}>
            <Text style={styles.cardTitle}>Pengingat harian otomatis</Text>
            <Text style={styles.cardCaption}>
              Dikirim dari Supabase, meski aplikasi tidak dibuka
            </Text>
          </View>
          {loadingReminder || savingReminder ? (
            <ActivityIndicator color={mealPrepTheme.primary} />
          ) : (
            <Switch
              accessibilityLabel="Aktifkan pengingat harian"
              value={reminderEnabled}
              onValueChange={handleToggleReminder}
              trackColor={{
                false: mealPrepTheme.border,
                true: mealPrepTheme.primaryLight,
              }}
              thumbColor={
                reminderEnabled ? mealPrepTheme.primary : mealPrepTheme.muted
              }
            />
          )}
        </View>
        <Text style={styles.reminderTimeLabel}>Jam pengingat (format 24 jam)</Text>
        <View style={styles.timeRow}>
          <TextInput
            accessibilityLabel="Jam pengingat harian"
            style={styles.timeInput}
            value={reminderTime}
            onChangeText={setReminderTime}
            placeholder="19:00"
            maxLength={5}
            editable={!loadingReminder && !savingReminder}
          />
          <Pressable
            accessibilityRole="button"
            disabled={loadingReminder || savingReminder}
            style={[
              styles.saveTimeButton,
              (loadingReminder || savingReminder) && styles.buttonDisabled,
            ]}
            onPress={saveReminderTime}
          >
            <Text style={styles.saveTimeButtonText}>Simpan jam</Text>
          </Pressable>
        </View>
        <Text style={styles.timeZoneNote}>
          Mengikuti zona waktu perangkat:{" "}
          {Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta"}
        </Text>
      </View>

      {token && (
        <View style={styles.tokenCard}>
          <View style={styles.tokenHeader}>
            <View style={styles.tokenHeadingCopy}>
              <Text style={styles.cardTitle}>Expo Push Token</Text>
              <Text style={styles.cardCaption}>
                Token unik untuk perangkat ini
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Salin Expo Push Token"
              style={styles.copyButton}
              onPress={copy}
            >
              <Ionicons
                name="copy-outline"
                size={17}
                color={mealPrepTheme.primaryDark}
              />
              <Text style={styles.copyButtonText}>Salin</Text>
            </Pressable>
          </View>
          <Text selectable style={styles.tokenText}>
            {token}
          </Text>
        </View>
      )}

      <View style={styles.guideCard}>
        <View style={styles.guideHeading}>
          <View style={styles.guideIcon}>
            <Ionicons
              name="flask-outline"
              size={19}
              color={mealPrepTheme.primary}
            />
          </View>
          <View>
            <Text style={styles.cardTitle}>Status remote push</Text>
            <Text style={styles.cardCaption}>Perlu Dev Client di perangkat</Text>
          </View>
        </View>
        <View style={styles.guideStep}>
          <Text style={styles.stepNumber}>1</Text>
          <Text style={styles.stepText}>
            Aktifkan pengingat agar token perangkat tersimpan di Supabase.
          </Text>
        </View>
        <View style={styles.guideStep}>
          <Text style={styles.stepNumber}>2</Text>
          <Text style={styles.stepText}>
            Supabase menjalankan pengiriman otomatis sesuai jam pilihan.
          </Text>
        </View>
        <View style={[styles.guideStep, styles.lastGuideStep]}>
          <Text style={styles.stepNumber}>3</Text>
          <Text style={styles.stepText}>
            Countdown memasak tetap terpisah sebagai notifikasi lokal.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 32,
    backgroundColor: mealPrepTheme.background,
  },
  hero: {
    borderRadius: 22,
    backgroundColor: mealPrepTheme.primaryDark,
    marginBottom: 16,
    padding: 20,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  heroIcon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: mealPrepTheme.accent,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  heroBadgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: mealPrepTheme.accent,
  },
  heroBadgeText: {
    color: mealPrepTheme.surface,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  eyebrow: {
    color: mealPrepTheme.accent,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  heroTitle: {
    color: mealPrepTheme.surface,
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 30,
    marginTop: 6,
  },
  heroDescription: {
    color: mealPrepTheme.primaryLight,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
  },
  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
    marginBottom: 12,
    padding: 14,
  },
  statusIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  statusIconSuccess: {
    backgroundColor: mealPrepTheme.primaryLight,
  },
  statusIconError: {
    backgroundColor: "#FDECEC",
  },
  statusCopy: {
    flex: 1,
  },
  statusLabel: {
    color: mealPrepTheme.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  statusMessage: {
    color: mealPrepTheme.text,
    fontSize: 12,
    lineHeight: 17,
  },
  registerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    borderRadius: 14,
    backgroundColor: mealPrepTheme.primary,
    marginBottom: 16,
    padding: 14,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  registerButtonText: {
    color: mealPrepTheme.surface,
    fontSize: 13,
    fontWeight: "800",
  },
  reminderCard: {
    borderRadius: 17,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
    marginBottom: 16,
    padding: 15,
  },
  reminderHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  reminderCopy: {
    flex: 1,
  },
  reminderTimeLabel: {
    color: mealPrepTheme.text,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  timeInput: {
    flex: 1,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.background,
    color: mealPrepTheme.text,
    fontSize: 15,
    fontWeight: "700",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  saveTimeButton: {
    borderRadius: 11,
    backgroundColor: mealPrepTheme.primary,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  saveTimeButtonText: {
    color: mealPrepTheme.surface,
    fontSize: 11,
    fontWeight: "800",
  },
  timeZoneNote: {
    color: mealPrepTheme.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 8,
  },
  tokenCard: {
    borderRadius: 17,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
    marginBottom: 16,
    padding: 15,
  },
  tokenHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 12,
  },
  tokenHeadingCopy: {
    flex: 1,
  },
  cardTitle: {
    color: mealPrepTheme.text,
    fontSize: 14,
    fontWeight: "800",
  },
  cardCaption: {
    color: mealPrepTheme.muted,
    fontSize: 11,
    marginTop: 3,
  },
  copyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 11,
    backgroundColor: mealPrepTheme.primaryLight,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  copyButtonText: {
    color: mealPrepTheme.primaryDark,
    fontSize: 11,
    fontWeight: "800",
  },
  tokenText: {
    color: mealPrepTheme.primaryDark,
    backgroundColor: mealPrepTheme.background,
    borderRadius: 11,
    fontFamily: "monospace",
    fontSize: 10,
    lineHeight: 16,
    padding: 11,
  },
  guideCard: {
    borderRadius: 17,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
    padding: 15,
  },
  guideHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  guideIcon: {
    width: 37,
    height: 37,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  guideStep: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 12,
  },
  lastGuideStep: {
    marginBottom: 14,
  },
  stepNumber: {
    width: 22,
    height: 22,
    overflow: "hidden",
    borderRadius: 11,
    backgroundColor: mealPrepTheme.primaryLight,
    color: mealPrepTheme.primaryDark,
    fontSize: 11,
    fontWeight: "800",
    lineHeight: 22,
    textAlign: "center",
  },
  stepText: {
    flex: 1,
    color: mealPrepTheme.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  payloadNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 12,
    backgroundColor: mealPrepTheme.primaryLight,
    padding: 11,
  },
  payloadText: {
    flex: 1,
    color: mealPrepTheme.primaryDark,
    fontSize: 11,
    lineHeight: 16,
  },
  payloadCode: {
    fontFamily: "monospace",
    fontWeight: "700",
  },
});

import { getRecipes, type Recipe } from "@/data/recipes";
import * as Notifications from "expo-notifications";
import { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { mealPrepTheme } from "@/constants/mealPrepTheme";
import { ensurePermission } from "@/lib/notificationService";

const recipes = getRecipes();
const DAILY_REMINDER_KIND = "mealprep-daily-reminder";

async function getScheduledDailyReminders() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled.filter(
    (notification) =>
      notification.content.data?.kind === DAILY_REMINDER_KIND,
  );
}

function showError(error: unknown) {
  const message =
    error instanceof Error ? error.message : "Terjadi kesalahan.";
  Alert.alert("Notifikasi gagal", message);
}

export default function NotificationsScreen() {
  const [selectedRecipeId, setSelectedRecipeId] = useState(
    recipes[0]?.id ?? "",
  );
  const [reminderHour, setReminderHour] = useState("08");
  const [reminderMinute, setReminderMinute] = useState("00");
  const [timerHours, setTimerHours] = useState("00");
  const [timerMinutes, setTimerMinutes] = useState("00");
  const [timerSeconds, setTimerSeconds] = useState("05");
  const [scheduledDailyNotificationId, setScheduledDailyNotificationId] =
    useState<string | null>(null);
  const [scheduledDailyTime, setScheduledDailyTime] = useState<string | null>(
    null,
  );
  const [scheduledNotificationId, setScheduledNotificationId] = useState<
    string | null
  >(null);
  const [isWorking, setIsWorking] = useState(false);

  const selectedRecipe = recipes.find(
    (recipe) => recipe.id === selectedRecipeId,
  );

  useEffect(() => {
    let active = true;

    const loadScheduledReminder = async () => {
      try {
        const [notification] = await getScheduledDailyReminders();
        if (!active || !notification) return;

        setScheduledDailyNotificationId(notification.identifier);
        const hour = notification.content.data?.hour;
        const minute = notification.content.data?.minute;
        if (typeof hour === "number" && typeof minute === "number") {
          setScheduledDailyTime(
            `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
          );
          setReminderHour(String(hour).padStart(2, "0"));
          setReminderMinute(String(minute).padStart(2, "0"));
        }
      } catch (error) {
        if (active) showError(error);
      }
    };

    void loadScheduledReminder();
    return () => {
      active = false;
    };
  }, []);

  const requestNotificationPermission = async () => {
    const granted = await ensurePermission();
    if (!granted) {
      Alert.alert(
        "Izin notifikasi diperlukan",
        "Izinkan notifikasi di pengaturan perangkat untuk mencoba pengingat.",
      );
      return false;
    }

    return true;
  };

  const createNotificationContent = (recipe: Recipe) => ({
    title: "Masakan Anda Sudah Siap",
    body: `${recipe.name} siap disajikan.`,
    data: {
      recipeId: recipe.id,
      screen: `/(app)/recipe/${recipe.id}`,
    },
  });

  const handleSendNow = async () => {
    if (!selectedRecipe) {
      Alert.alert("Pilih resep", "Pilih resep sebelum membuat notifikasi.");
      return;
    }

    setIsWorking(true);
    try {
      if (!(await requestNotificationPermission())) return;

      await Notifications.scheduleNotificationAsync({
        content: createNotificationContent(selectedRecipe),
        trigger: null,
      });
    } catch (error) {
      showError(error);
    } finally {
      setIsWorking(false);
    }
  };

  const handleSchedule = async () => {
    if (!selectedRecipe) {
      Alert.alert("Pilih resep", "Pilih resep sebelum membuat notifikasi.");
      return;
    }

    const timerValues = [timerHours, timerMinutes, timerSeconds];
    if (timerValues.some((value) => !/^\d{1,2}$/.test(value))) {
      Alert.alert("Durasi tidak valid", "Isi jam, menit, dan detik dengan angka.");
      return;
    }

    const hours = Number(timerHours);
    const minutes = Number(timerMinutes);
    const seconds = Number(timerSeconds);
    if (hours > 23 || minutes > 59 || seconds > 59) {
      Alert.alert(
        "Durasi tidak valid",
        "Gunakan format: jam 00–23, menit 00–59, dan detik 00–59.",
      );
      return;
    }

    const delayInSeconds = hours * 3600 + minutes * 60 + seconds;
    if (delayInSeconds === 0) {
      Alert.alert("Durasi tidak valid", "Atur hitung mundur lebih dari 0 detik.");
      return;
    }

    setIsWorking(true);
    try {
      if (!(await requestNotificationPermission())) return;

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: createNotificationContent(selectedRecipe),
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: delayInSeconds,
          ...(Platform.OS === "android"
            ? { channelId: "meal-prep-default" }
            : {}),
        },
      });

      setScheduledNotificationId(notificationId);
      Alert.alert(
        "Timer resep dimulai",
        `Notifikasi akan muncul dalam ${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}. Ketuk untuk membuka resep.`,
      );
    } catch (error) {
      showError(error);
    } finally {
      setIsWorking(false);
    }
  };

  const handleCancelSchedule = async () => {
    if (!scheduledNotificationId) {
      Alert.alert(
        "Tidak ada jadwal",
        "Buat pengingat terjadwal sebelum membatalkannya.",
      );
      return;
    }

    try {
      await Notifications.cancelScheduledNotificationAsync(
        scheduledNotificationId,
      );
      setScheduledNotificationId(null);
      Alert.alert("Dibatalkan", "Pengingat terjadwal sudah dibatalkan.");
    } catch (error) {
      showError(error);
    }
  };

  const handleScheduleDailyReminder = async () => {
    if (!/^\d{1,2}$/.test(reminderHour) || !/^\d{1,2}$/.test(reminderMinute)) {
      Alert.alert("Waktu tidak valid", "Isi jam dan menit dengan angka.");
      return;
    }

    const hour = Number(reminderHour);
    const minute = Number(reminderMinute);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      Alert.alert(
        "Waktu tidak valid",
        "Gunakan format 24 jam: jam 00–23 dan menit 00–59.",
      );
      return;
    }

    setIsWorking(true);
    try {
      if (!(await requestNotificationPermission())) return;

      const previousReminders = await getScheduledDailyReminders();
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: "Waktunya menyiapkan meal!",
          body: "Yuk, siapkan menu sehatmu untuk hari ini.",
          data: {
            kind: DAILY_REMINDER_KIND,
            hour,
            minute,
            screen: "/(app)/calendar",
          },
        },
        trigger:
          Platform.OS === "android"
            ? {
                type: Notifications.SchedulableTriggerInputTypes.DAILY,
                hour,
                minute,
                channelId: "meal-prep-default",
              }
            : {
                type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
                hour,
                minute,
                repeats: true,
              },
      });

      setScheduledDailyNotificationId(notificationId);
      setScheduledDailyTime(
        `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
      );
      await Promise.all(
        previousReminders.map((notification) =>
          Notifications.cancelScheduledNotificationAsync(
            notification.identifier,
          ),
        ),
      );
      Alert.alert(
        "Pengingat harian aktif",
        `Notifikasi akan muncul setiap hari pukul ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}.`,
      );
    } catch (error) {
      showError(error);
    } finally {
      setIsWorking(false);
    }
  };

  const handleCancelDailyReminder = async () => {
    setIsWorking(true);
    try {
      const scheduledReminders = await getScheduledDailyReminders();
      if (scheduledReminders.length === 0) {
        setScheduledDailyNotificationId(null);
        setScheduledDailyTime(null);
        Alert.alert("Tidak ada pengingat", "Belum ada pengingat harian aktif.");
        return;
      }

      await Promise.all(
        scheduledReminders.map((notification) =>
          Notifications.cancelScheduledNotificationAsync(
            notification.identifier,
          ),
        ),
      );
      setScheduledDailyNotificationId(null);
      setScheduledDailyTime(null);
      Alert.alert("Pengingat dibatalkan", "Pengingat harian sudah dimatikan.");
    } catch (error) {
      showError(error);
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Ionicons
            name="notifications-outline"
            size={24}
            color={mealPrepTheme.primary}
          />
        </View>
        <Text style={styles.eyebrow}>PENGINGAT MEALPREP</Text>
        <Text style={styles.title}>Masakanmu, tepat pada waktunya.</Text>
        <Text style={styles.description}>
          Atur pengingat harian dan timer resep sesuai rutinitasmu.
        </Text>
      </View>

      <View style={styles.dailyCard}>
        <View style={styles.dailyCardHeader}>
          <View style={styles.dailyIcon}>
            <Ionicons
              name="calendar-outline"
              size={21}
              color={mealPrepTheme.primary}
            />
          </View>
          <View style={styles.dailyHeaderCopy}>
            <Text style={styles.dailyTitle}>Pengingat meal harian</Text>
            <Text style={styles.dailyCaption}>Berulang setiap hari</Text>
          </View>
          <Ionicons
            name={
              scheduledDailyNotificationId
                ? "checkmark-circle"
                : "time-outline"
            }
            size={21}
            color={
              scheduledDailyNotificationId
                ? mealPrepTheme.primary
                : mealPrepTheme.muted
            }
          />
        </View>

        <Text style={styles.timeLabel}>Pilih waktu (format 24 jam)</Text>
        <View style={styles.timeInputRow}>
          <View style={styles.timeInputGroup}>
            <Text style={styles.timeInputLabel}>JAM</Text>
            <TextInput
              accessibilityLabel="Jam pengingat"
              style={styles.timeInput}
              value={reminderHour}
              onChangeText={setReminderHour}
              keyboardType="number-pad"
              maxLength={2}
              selectTextOnFocus
            />
          </View>
          <Text style={styles.timeSeparator}>:</Text>
          <View style={styles.timeInputGroup}>
            <Text style={styles.timeInputLabel}>MENIT</Text>
            <TextInput
              accessibilityLabel="Menit pengingat"
              style={styles.timeInput}
              value={reminderMinute}
              onChangeText={setReminderMinute}
              keyboardType="number-pad"
              maxLength={2}
              selectTextOnFocus
            />
          </View>
        </View>

        {scheduledDailyTime && (
          <View style={styles.activeReminder}>
            <Ionicons
              name="notifications"
              size={16}
              color={mealPrepTheme.primary}
            />
            <Text style={styles.activeReminderText}>
              Pengingat aktif setiap hari pukul {scheduledDailyTime}
            </Text>
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          style={[
            styles.dailyPrimaryButton,
            isWorking && styles.disabledButton,
          ]}
          onPress={handleScheduleDailyReminder}
          disabled={isWorking}
        >
          <Ionicons
            name="alarm-outline"
            size={19}
            color={mealPrepTheme.surface}
          />
          <Text style={styles.primaryButtonText}>
            {scheduledDailyNotificationId
              ? "Perbarui waktu pengingat"
              : "Aktifkan pengingat harian"}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={[
            styles.dailyCancelButton,
            (!scheduledDailyNotificationId || isWorking) &&
              styles.disabledButton,
          ]}
          onPress={handleCancelDailyReminder}
          disabled={!scheduledDailyNotificationId || isWorking}
        >
          <Text style={styles.dailyCancelText}>Matikan pengingat harian</Text>
        </Pressable>
        <Text style={styles.dailyFootnote}>
          Notifikasi tetap dijadwalkan saat aplikasi ditutup. Waktu pengiriman
          dapat sedikit tertunda oleh pengaturan baterai perangkat.
        </Text>
      </View>

      <Text style={styles.label}>Pilih resep untuk timer sekali jalan</Text>
      <View style={styles.recipeList}>
        {recipes.map((recipe) => {
          const isSelected = recipe.id === selectedRecipeId;

          return (
            <Pressable
              key={recipe.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={[
                styles.recipeOption,
                isSelected && styles.selectedRecipeOption,
              ]}
              onPress={() => setSelectedRecipeId(recipe.id)}
            >
              <View
                style={[
                  styles.recipeIcon,
                  isSelected && styles.selectedRecipeIcon,
                ]}
              >
                <Ionicons
                  name="restaurant-outline"
                  size={19}
                  color={isSelected ? mealPrepTheme.primary : mealPrepTheme.muted}
                />
              </View>
              <Text
                style={[
                  styles.recipeOptionText,
                  isSelected && styles.selectedRecipeOptionText,
                ]}
              >
                {recipe.name}
              </Text>
              <Ionicons
                name={isSelected ? "checkmark-circle" : "ellipse-outline"}
                size={20}
                color={isSelected ? mealPrepTheme.primary : mealPrepTheme.border}
              />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.timerCard}>
        <View style={styles.timerHeading}>
          <View style={styles.timerIcon}>
            <Ionicons
              name="timer-outline"
              size={20}
              color={mealPrepTheme.primary}
            />
          </View>
          <View style={styles.timerHeadingCopy}>
            <Text style={styles.timerTitle}>Atur hitung mundur</Text>
            <Text style={styles.timerCaption}>
              Notifikasi resep muncul saat timer selesai
            </Text>
          </View>
        </View>
        <View style={styles.timerInputRow}>
          <View style={styles.timerInputGroup}>
            <Text style={styles.timerInputLabel}>JAM</Text>
            <TextInput
              accessibilityLabel="Durasi jam"
              style={styles.timerInput}
              value={timerHours}
              onChangeText={setTimerHours}
              keyboardType="number-pad"
              maxLength={2}
              selectTextOnFocus
            />
          </View>
          <Text style={styles.timerSeparator}>:</Text>
          <View style={styles.timerInputGroup}>
            <Text style={styles.timerInputLabel}>MENIT</Text>
            <TextInput
              accessibilityLabel="Durasi menit"
              style={styles.timerInput}
              value={timerMinutes}
              onChangeText={setTimerMinutes}
              keyboardType="number-pad"
              maxLength={2}
              selectTextOnFocus
            />
          </View>
          <Text style={styles.timerSeparator}>:</Text>
          <View style={styles.timerInputGroup}>
            <Text style={styles.timerInputLabel}>DETIK</Text>
            <TextInput
              accessibilityLabel="Durasi detik"
              style={styles.timerInput}
              value={timerSeconds}
              onChangeText={setTimerSeconds}
              keyboardType="number-pad"
              maxLength={2}
              selectTextOnFocus
            />
          </View>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        style={[styles.primaryButton, isWorking && styles.disabledButton]}
        onPress={handleSendNow}
        disabled={isWorking}
      >
        <Ionicons
          name="paper-plane-outline"
          size={18}
          color={mealPrepTheme.surface}
        />
        <Text style={styles.primaryButtonText}>Kirim sekarang</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        style={[styles.secondaryButton, isWorking && styles.disabledButton]}
        onPress={handleSchedule}
        disabled={isWorking}
      >
        <Ionicons
          name="time-outline"
          size={19}
          color={mealPrepTheme.primary}
        />
        <Text style={styles.secondaryButtonText}>Mulai timer resep</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        style={styles.cancelButton}
        onPress={handleCancelSchedule}
      >
        <Ionicons
          name="close-circle-outline"
          size={19}
          color={mealPrepTheme.danger}
        />
      <Text style={styles.cancelButtonText}>Batalkan timer resep</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 36,
    backgroundColor: mealPrepTheme.background,
  },
  hero: {
    borderRadius: 22,
    backgroundColor: mealPrepTheme.primaryDark,
    marginBottom: 24,
    padding: 20,
  },
  heroIcon: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: mealPrepTheme.accent,
    marginBottom: 14,
  },
  eyebrow: {
    color: mealPrepTheme.accent,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.9,
  },
  title: {
    color: mealPrepTheme.surface,
    fontSize: 23,
    fontWeight: "bold",
    lineHeight: 29,
    marginTop: 6,
  },
  description: {
    color: mealPrepTheme.primaryLight,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
  },
  dailyCard: {
    borderRadius: 19,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
    marginBottom: 24,
    padding: 16,
  },
  dailyCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  dailyIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  dailyHeaderCopy: {
    flex: 1,
  },
  dailyTitle: {
    color: mealPrepTheme.text,
    fontSize: 14,
    fontWeight: "800",
  },
  dailyCaption: {
    color: mealPrepTheme.muted,
    fontSize: 11,
    marginTop: 3,
  },
  timeLabel: {
    color: mealPrepTheme.text,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
  },
  timeInputRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginBottom: 14,
  },
  timeInputGroup: {
    width: 88,
    alignItems: "center",
    borderRadius: 14,
    backgroundColor: mealPrepTheme.background,
    padding: 8,
  },
  timeInputLabel: {
    color: mealPrepTheme.muted,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  timeInput: {
    width: "100%",
    color: mealPrepTheme.primaryDark,
    fontSize: 25,
    fontWeight: "800",
    textAlign: "center",
    paddingVertical: 3,
  },
  timeSeparator: {
    color: mealPrepTheme.primary,
    fontSize: 24,
    fontWeight: "800",
    marginTop: 10,
  },
  activeReminder: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 11,
    backgroundColor: mealPrepTheme.primaryLight,
    marginBottom: 12,
    padding: 10,
  },
  activeReminderText: {
    flex: 1,
    color: mealPrepTheme.primaryDark,
    fontSize: 11,
    fontWeight: "700",
  },
  dailyPrimaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 13,
    backgroundColor: mealPrepTheme.primary,
    padding: 13,
  },
  dailyCancelButton: {
    alignItems: "center",
    paddingVertical: 12,
  },
  dailyCancelText: {
    color: mealPrepTheme.danger,
    fontSize: 12,
    fontWeight: "700",
  },
  dailyFootnote: {
    color: mealPrepTheme.muted,
    fontSize: 10,
    lineHeight: 15,
    textAlign: "center",
    marginTop: 2,
  },
  timerCard: {
    borderRadius: 16,
    backgroundColor: mealPrepTheme.surface,
    marginBottom: 14,
    padding: 14,
  },
  timerHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  timerIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  timerHeadingCopy: {
    flex: 1,
  },
  timerTitle: {
    color: mealPrepTheme.text,
    fontSize: 13,
    fontWeight: "800",
  },
  timerCaption: {
    color: mealPrepTheme.muted,
    fontSize: 10,
    marginTop: 3,
  },
  timerInputRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  timerInputGroup: {
    flex: 1,
    maxWidth: 86,
    alignItems: "center",
    borderRadius: 12,
    backgroundColor: mealPrepTheme.background,
    padding: 7,
  },
  timerInputLabel: {
    color: mealPrepTheme.muted,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  timerInput: {
    width: "100%",
    color: mealPrepTheme.primaryDark,
    fontSize: 21,
    fontWeight: "800",
    textAlign: "center",
    paddingVertical: 2,
  },
  timerSeparator: {
    color: mealPrepTheme.primary,
    fontSize: 20,
    fontWeight: "800",
    marginTop: 8,
  },
  label: {
    color: mealPrepTheme.text,
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 11,
  },
  recipeList: {
    gap: 8,
    marginBottom: 18,
  },
  recipeOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: mealPrepTheme.surface,
    borderColor: mealPrepTheme.border,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  recipeIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: mealPrepTheme.background,
  },
  selectedRecipeIcon: {
    backgroundColor: mealPrepTheme.accent,
  },
  selectedRecipeOption: {
    borderColor: mealPrepTheme.primary,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  recipeOptionText: {
    flex: 1,
    color: mealPrepTheme.text,
    fontWeight: "600",
  },
  selectedRecipeOptionText: {
    color: mealPrepTheme.primaryDark,
    fontWeight: "700",
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: mealPrepTheme.primary,
    borderRadius: 14,
    marginBottom: 10,
    padding: 14,
  },
  primaryButtonText: {
    color: mealPrepTheme.surface,
    fontWeight: "bold",
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: mealPrepTheme.primaryLight,
    borderRadius: 14,
    marginBottom: 10,
    padding: 14,
  },
  secondaryButtonText: {
    color: mealPrepTheme.primaryDark,
    fontWeight: "bold",
  },
  cancelButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderColor: mealPrepTheme.danger,
    backgroundColor: mealPrepTheme.surface,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  cancelButtonText: {
    color: mealPrepTheme.danger,
    fontWeight: "bold",
  },
  disabledButton: {
    opacity: 0.6,
  },
});

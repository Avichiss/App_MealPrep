import { mealPrepTheme } from "@/constants/mealPrepTheme";
import { Ionicons } from "@expo/vector-icons";
import * as Calendar from "expo-calendar/legacy";
import { useRouter } from "expo-router";
import { useState } from "react";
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

function getLocalDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDateTime(dateValue: string, timeValue: string) {
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue.trim());
  const timeParts = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeValue.trim());
  if (!dateParts || !timeParts) return null;

  const [, yearText, monthText, dayText] = dateParts;
  const [, hourText, minuteText] = timeParts;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const date = new Date(year, month - 1, day, hour, minute);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export default function MealCalendar() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(getLocalDateInputValue(new Date()));
  const [startTime, setStartTime] = useState("18:00");
  const [endTime, setEndTime] = useState("19:00");
  const [saving, setSaving] = useState(false);

  async function addEvent() {
    if (Platform.OS === "web") {
      Alert.alert(
        "Tidak tersedia di web",
        "Penambahan acara kalender tersedia di aplikasi Android atau iOS.",
      );
      return;
    }

    const eventTitle = title.trim();
    const startDate = parseLocalDateTime(date, startTime);
    const endDate = parseLocalDateTime(date, endTime);

    if (!eventTitle) {
      Alert.alert("Perhatian", "Nama kegiatan wajib diisi.");
      return;
    }
    if (!startDate || !endDate) {
      Alert.alert(
        "Format tidak valid",
        "Gunakan tanggal YYYY-MM-DD dan waktu 24 jam HH:mm.",
      );
      return;
    }
    if (endDate <= startDate) {
      Alert.alert(
        "Waktu tidak valid",
        "Waktu selesai harus setelah waktu mulai.",
      );
      return;
    }

    setSaving(true);
    try {
      const permission = await Calendar.requestCalendarPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert(
          "Izin kalender diperlukan",
          "Izinkan akses kalender di pengaturan perangkat untuk menyimpan jadwal.",
        );
        return;
      }

      const availableCalendars = await Calendar.getCalendarsAsync(
        Calendar.EntityTypes.EVENT,
      );
      const writableCalendars = availableCalendars.filter(
        (item) => item.allowsModifications,
      );

      if (writableCalendars.length === 0) {
        throw new Error(
          "Tidak ada kalender yang bisa ditulis. Tambahkan atau aktifkan akun kalender pada perangkat.",
        );
      }

      const googleCalendar = writableCalendars.find((item) =>
        `${item.source?.name ?? ""} ${item.name ?? ""} ${item.title}`
          .toLowerCase()
          .includes("google"),
      );
      const defaultIosCalendar =
        Platform.OS === "ios" ? await Calendar.getDefaultCalendarAsync() : null;
      const androidSyncedCalendar =
        Platform.OS === "android"
          ? (writableCalendars.find(
              (item) => item.isPrimary && item.isSynced,
            ) ?? writableCalendars.find((item) => item.isSynced))
          : null;
      const targetCalendar =
        Platform.OS === "ios"
          ? defaultIosCalendar?.allowsModifications
            ? defaultIosCalendar
            : writableCalendars[0]
          : (googleCalendar ?? androidSyncedCalendar);

      if (!targetCalendar?.allowsModifications) {
        throw new Error(
          Platform.OS === "android"
            ? "Tidak ditemukan kalender Android yang tersinkron dan bisa ditulis. Tambahkan akun Google di pengaturan perangkat."
            : "Tidak ditemukan kalender perangkat yang bisa ditulis.",
        );
      }

      await Calendar.createEventAsync(targetCalendar.id, {
        title: eventTitle,
        startDate,
        endDate,
        allDay: false,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });

      Alert.alert(
        "Jadwal tersimpan",
        `“${eventTitle}” berhasil ditambahkan ke kalender ${targetCalendar.title} di perangkat.`,
      );
      setTitle("");
    } catch (error) {
      Alert.alert(
        "Gagal menyimpan jadwal",
        error instanceof Error ? error.message : "Terjadi kesalahan kalender.",
      );
    } finally {
      setSaving(false);
    }
  }

  function setDateOffset(days: number) {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + days);
    setDate(getLocalDateInputValue(targetDate));
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Ionicons
            name="calendar-outline"
            size={24}
            color={mealPrepTheme.primary}
          />
        </View>
        <Text style={styles.eyebrow}>MEAL PLAN</Text>
        <Text style={styles.heading}>Atur jadwal masakmu</Text>
        <Text style={styles.description}>
          Rencanakan persiapan makanan dan simpan langsung ke kalender
          perangkat.
        </Text>
      </View>

      {Platform.OS === "web" && (
        <Text style={styles.webNotice}>
          Kalender perangkat hanya tersedia di aplikasi Android atau iOS.
        </Text>
      )}

      <View style={styles.formCard}>
        <Text style={styles.label}>Nama kegiatan</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons
            name="restaurant-outline"
            size={19}
            color={mealPrepTheme.muted}
          />
          <TextInput
            style={styles.input}
            placeholder="Contoh: Persiapan makan siang"
            placeholderTextColor={mealPrepTheme.muted}
            value={title}
            onChangeText={setTitle}
            editable={!saving}
          />
        </View>

        <View style={styles.labelRow}>
          <Text style={styles.label}>Tanggal</Text>
          <Text style={styles.formatHint}>YYYY-MM-DD</Text>
        </View>
        <View style={styles.inputWithIcon}>
          <Ionicons
            name="calendar-clear-outline"
            size={19}
            color={mealPrepTheme.muted}
          />
          <TextInput
            style={styles.input}
            placeholder="2026-12-21"
            placeholderTextColor={mealPrepTheme.muted}
            value={date}
            onChangeText={setDate}
            autoCapitalize="none"
            editable={!saving}
          />
        </View>
        <View style={styles.dateShortcuts}>
          <Pressable
            style={styles.dateShortcut}
            onPress={() => setDateOffset(0)}
            disabled={saving}
          >
            <Text style={styles.dateShortcutText}>Hari ini</Text>
          </Pressable>
          <Pressable
            style={styles.dateShortcut}
            onPress={() => setDateOffset(1)}
            disabled={saving}
          >
            <Text style={styles.dateShortcutText}>Besok</Text>
          </Pressable>
        </View>

        <View style={styles.timeRow}>
          <View style={styles.timeField}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Mulai</Text>
              <Ionicons
                name="time-outline"
                size={15}
                color={mealPrepTheme.muted}
              />
            </View>
            <TextInput
              style={styles.timeInput}
              placeholder="18:00"
              placeholderTextColor={mealPrepTheme.muted}
              value={startTime}
              onChangeText={setStartTime}
              keyboardType="numbers-and-punctuation"
              editable={!saving}
            />
          </View>
          <View style={styles.timeField}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Selesai</Text>
              <Ionicons
                name="time-outline"
                size={15}
                color={mealPrepTheme.muted}
              />
            </View>
            <TextInput
              style={styles.timeInput}
              placeholder="19:00"
              placeholderTextColor={mealPrepTheme.muted}
              value={endTime}
              onChangeText={setEndTime}
              keyboardType="numbers-and-punctuation"
              editable={!saving}
            />
          </View>
        </View>

        <Text style={styles.helperText}>
          Gunakan format waktu 24 jam, misalnya 18:00.
        </Text>
      </View>

      <View style={styles.calendarNote}>
        <Ionicons
          name="cloud-done-outline"
          size={20}
          color={mealPrepTheme.primary}
        />
        <Text style={styles.calendarNoteText}>
          Jadwal tersimpan di kalender perangkat dan tetap ada setelah aplikasi
          ditutup.
        </Text>
      </View>

      <Pressable
        style={[
          styles.primaryButton,
          (saving || Platform.OS === "web") && styles.disabledButton,
        ]}
        onPress={addEvent}
        disabled={saving || Platform.OS === "web"}
      >
        {saving ? (
          <Text style={styles.primaryButtonText}>Menyimpan jadwal...</Text>
        ) : (
          <>
            <Ionicons name="calendar" size={19} color={mealPrepTheme.surface} />
            <Text style={styles.primaryButtonText}>
              {Platform.OS === "web"
                ? "Hanya tersedia di perangkat"
                : "Simpan ke kalender"}
            </Text>
          </>
        )}
      </Pressable>

      <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={17} color={mealPrepTheme.primary} />
        <Text style={styles.secondaryButtonText}>Kembali</Text>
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
    marginBottom: 18,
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
    letterSpacing: 1,
  },
  heading: {
    color: mealPrepTheme.surface,
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 6,
  },
  description: {
    color: mealPrepTheme.primaryLight,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
  },
  webNotice: {
    color: mealPrepTheme.primaryDark,
    backgroundColor: mealPrepTheme.primaryLight,
    borderRadius: 12,
    padding: 13,
    marginBottom: 15,
  },
  formCard: {
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    borderRadius: 19,
    backgroundColor: mealPrepTheme.surface,
    padding: 16,
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 7,
  },
  label: {
    color: mealPrepTheme.text,
    fontSize: 14,
    fontWeight: "700",
  },
  formatHint: {
    color: mealPrepTheme.muted,
    fontSize: 11,
  },
  inputWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    borderRadius: 12,
    backgroundColor: mealPrepTheme.background,
    marginBottom: 15,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    color: mealPrepTheme.text,
    paddingVertical: 12,
    fontSize: 16,
  },
  dateShortcuts: {
    flexDirection: "row",
    gap: 8,
    marginTop: -7,
    marginBottom: 16,
  },
  dateShortcut: {
    borderRadius: 14,
    backgroundColor: mealPrepTheme.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  dateShortcutText: {
    color: mealPrepTheme.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  timeRow: {
    flexDirection: "row",
    gap: 12,
  },
  timeField: {
    flex: 1,
  },
  timeInput: {
    color: mealPrepTheme.text,
    backgroundColor: mealPrepTheme.background,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 10,
    fontSize: 16,
  },
  helperText: {
    color: mealPrepTheme.muted,
    fontSize: 11,
    marginTop: 1,
  },
  calendarNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    backgroundColor: mealPrepTheme.primaryLight,
    marginBottom: 16,
    padding: 13,
  },
  calendarNoteText: {
    flex: 1,
    color: mealPrepTheme.primaryDark,
    fontSize: 12,
    lineHeight: 17,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: mealPrepTheme.primary,
    padding: 14,
    borderRadius: 14,
    marginTop: 6,
  },
  primaryButtonText: {
    color: mealPrepTheme.surface,
    fontWeight: "bold",
    fontSize: 14,
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
    padding: 13,
    borderRadius: 14,
    marginTop: 10,
  },
  secondaryButtonText: {
    color: mealPrepTheme.primaryDark,
    fontWeight: "bold",
  },
  disabledButton: {
    opacity: 0.65,
  },
});

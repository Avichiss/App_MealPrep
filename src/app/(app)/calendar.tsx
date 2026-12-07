import { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Calendar from "expo-calendar/legacy";
import { useRouter } from "expo-router";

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
        "Penambahan acara kalender tersedia di aplikasi Android atau iOS."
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
        "Gunakan tanggal YYYY-MM-DD dan waktu 24 jam HH:mm."
      );
      return;
    }
    if (endDate <= startDate) {
      Alert.alert("Waktu tidak valid", "Waktu selesai harus setelah waktu mulai.");
      return;
    }

    setSaving(true);
    try {
      const permission = await Calendar.requestCalendarPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert(
          "Izin kalender diperlukan",
          "Izinkan akses kalender di pengaturan perangkat untuk menyimpan jadwal."
        );
        return;
      }

      const availableCalendars = await Calendar.getCalendarsAsync(
        Calendar.EntityTypes.EVENT
      );
      const writableCalendars = availableCalendars.filter(
        (item) => item.allowsModifications
      );

      if (writableCalendars.length === 0) {
        throw new Error(
          "Tidak ada kalender yang bisa ditulis. Tambahkan atau aktifkan akun kalender pada perangkat."
        );
      }

      const googleCalendar = writableCalendars.find((item) =>
        `${item.source?.name ?? ""} ${item.name ?? ""} ${item.title}`
          .toLowerCase()
          .includes("google")
      );
      const defaultIosCalendar =
        Platform.OS === "ios"
          ? await Calendar.getDefaultCalendarAsync()
          : null;
      const androidSyncedCalendar =
        Platform.OS === "android"
          ? writableCalendars.find((item) => item.isPrimary && item.isSynced) ??
            writableCalendars.find((item) => item.isSynced)
          : null;
      const targetCalendar =
        Platform.OS === "ios"
          ? defaultIosCalendar?.allowsModifications
            ? defaultIosCalendar
            : writableCalendars[0]
          : googleCalendar ?? androidSyncedCalendar;

      if (!targetCalendar?.allowsModifications) {
        throw new Error(
          Platform.OS === "android"
            ? "Tidak ditemukan kalender Android yang tersinkron dan bisa ditulis. Tambahkan akun Google di pengaturan perangkat."
            : "Tidak ditemukan kalender perangkat yang bisa ditulis."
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
        `“${eventTitle}” berhasil ditambahkan ke kalender ${targetCalendar.title} di perangkat.`
      );
      setTitle("");
    } catch (error) {
      Alert.alert(
        "Gagal menyimpan jadwal",
        error instanceof Error ? error.message : "Terjadi kesalahan kalender."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Jadwalkan Meal Prep</Text>
      <Text style={styles.description}>
        Jadwal disimpan ke kalender perangkat dan tetap tersedia setelah aplikasi
        ditutup.
      </Text>
      {Platform.OS === "web" && (
        <Text style={styles.webNotice}>
          Kalender perangkat hanya tersedia di aplikasi Android atau iOS.
        </Text>
      )}

      <Text style={styles.label}>Nama kegiatan</Text>
      <TextInput
        style={styles.input}
        placeholder="Contoh: Meal prep ayam"
        value={title}
        onChangeText={setTitle}
        editable={!saving}
      />

      <Text style={styles.label}>Tanggal (YYYY-MM-DD)</Text>
      <TextInput
        style={styles.input}
        placeholder="2026-12-08"
        value={date}
        onChangeText={setDate}
        autoCapitalize="none"
        editable={!saving}
      />

      <Text style={styles.label}>Waktu mulai (HH:mm)</Text>
      <TextInput
        style={styles.input}
        placeholder="18:00"
        value={startTime}
        onChangeText={setStartTime}
        keyboardType="numbers-and-punctuation"
        editable={!saving}
      />

      <Text style={styles.label}>Waktu selesai (HH:mm)</Text>
      <TextInput
        style={styles.input}
        placeholder="19:00"
        value={endTime}
        onChangeText={setEndTime}
        keyboardType="numbers-and-punctuation"
        editable={!saving}
      />

      <Pressable
        style={[
          styles.primaryButton,
          (saving || Platform.OS === "web") && styles.disabledButton,
        ]}
        onPress={addEvent}
        disabled={saving || Platform.OS === "web"}
      >
        <Text style={styles.primaryButtonText}>
          {saving
            ? "Menyimpan..."
            : Platform.OS === "web"
              ? "Hanya tersedia di perangkat"
              : "Simpan ke Kalender"}
        </Text>
      </Pressable>

      <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
        <Text style={styles.secondaryButtonText}>Kembali</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#fffaf0",
  },
  heading: {
    color: "#704214",
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 8,
  },
  description: {
    color: "#75634f",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 18,
  },
  webNotice: {
    color: "#704214",
    backgroundColor: "#f3e6d0",
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  label: {
    color: "#704214",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cbbba0",
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    fontSize: 16,
  },
  primaryButton: {
    backgroundColor: "#8b5e34",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 6,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 16,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: "#8b5e34",
    padding: 13,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  secondaryButtonText: {
    color: "#704214",
    fontWeight: "bold",
  },
  disabledButton: {
    opacity: 0.65,
  },
});

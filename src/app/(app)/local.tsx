import { useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import {
  clearAllReminders,
  completeMissionAndCancelAlert,
  ensurePermission,
  scheduleFiveSecondNotification,
  scheduleMissionAlert,
  sendInstantNotification,
} from "@/lib/notificationService";

export default function LocalNotificationScreen() {
  const missionAlertId = useRef<string | null>(null);
  const [status, setStatus] = useState("Belum ada pengingat aktif.");

  const guard = async (action: () => Promise<void>) => {
    try {
      if (!(await ensurePermission())) {
        Alert.alert("Izin ditolak", "Aktifkan izin notifikasi di pengaturan HP.");
        return;
      }
      await action();
    } catch (error) {
      Alert.alert(
        "Notifikasi tidak tersedia",
        error instanceof Error ? error.message : String(error),
      );
    }
  };

  const startMission = () =>
    guard(async () => {
      missionAlertId.current = await scheduleMissionAlert(30);
      setStatus("Pengingat Meal Prep aktif (30 detik).");
    });

  const completeMission = () =>
    guard(async () => {
      if (!missionAlertId.current) {
        Alert.alert("Tidak ada pengingat", "Mulai pengingat dulu.");
        return;
      }
      await completeMissionAndCancelAlert(missionAlertId.current);
      missionAlertId.current = null;
      setStatus("Pengingat spesifik dibatalkan.");
      Alert.alert("Pengingat dibatalkan", "Jadwal lain tidak ikut dibatalkan.");
    });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Notifikasi Lokal</Text>
      <Text style={styles.status}>{status}</Text>

      <Pressable
        style={styles.button}
        onPress={() =>
          guard(async () => {
            await sendInstantNotification();
          })
        }
      >
        <Text style={styles.buttonText}>Kirim Sekarang</Text>
      </Pressable>
      <Pressable
        style={styles.button}
        onPress={() =>
          guard(async () => {
            await scheduleFiveSecondNotification();
          })
        }
      >
        <Text style={styles.buttonText}>Kirim 5 Detik Lagi</Text>
      </Pressable>
      <Pressable style={styles.button} onPress={startMission}>
        <Text style={styles.buttonText}>Mulai Pengingat (30 detik)</Text>
      </Pressable>
      <Pressable style={styles.button} onPress={completeMission}>
        <Text style={styles.buttonText}>Selesaikan & Batalkan Pengingat Ini</Text>
      </Pressable>
      <Pressable
        style={[styles.button, styles.danger]}
        onPress={() =>
          guard(async () => {
            await clearAllReminders();
            missionAlertId.current = null;
            setStatus("Semua jadwal dibatalkan.");
          })
        }
      >
        <Text style={styles.buttonText}>Batalkan Semua Pengingat</Text>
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
  title: {
    color: "#704214",
    fontSize: 26,
    fontWeight: "bold",
  },
  status: {
    color: "#75634f",
    marginTop: 8,
    marginBottom: 20,
  },
  button: {
    backgroundColor: "#8b5e34",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
  },
  danger: { backgroundColor: "#a13a32" },
  buttonText: { color: "#fff", fontWeight: "bold" },
});

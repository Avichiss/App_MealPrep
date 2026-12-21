import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { registerForPushNotificationsAsync } from "@/lib/notificationService";

export default function PushScreen() {
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState("Belum terdaftar.");

  const register = async () => {
    try {
      setStatus("Meminta izin dan token...");
      const result = await registerForPushNotificationsAsync();
      setToken(result);
      setStatus(result ? "Perangkat terdaftar." : "Gagal mendapat token.");
    } catch (error) {
      setStatus(
        `Gagal: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  };

  const copy = async () => {
    if (!token) return;
    await Clipboard.setStringAsync(token);
    Alert.alert("Tersalin", "Token disalin ke clipboard.");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Remote Push</Text>
      <Text style={styles.status}>Status: {status}</Text>
      <Pressable style={styles.button} onPress={register}>
        <Text style={styles.buttonText}>Daftarkan Perangkat</Text>
      </Pressable>
      {token && (
        <>
          <Text selectable style={styles.token}>
            {token}
          </Text>
          <Pressable style={styles.button} onPress={copy}>
            <Text style={styles.buttonText}>Salin Token</Text>
          </Pressable>
          <Text style={styles.hint}>
            Tempel token ke Expo Push Notification Tool dan kirim data JSON
            {" {\"screen\":\"/(app)/camera\"}"} untuk menguji routing.
          </Text>
        </>
      )}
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
  buttonText: { color: "#fff", fontWeight: "bold" },
  token: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#cbbba0",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  hint: { color: "#75634f", lineHeight: 20 },
});

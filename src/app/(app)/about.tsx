import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { mealPrepTheme } from "@/constants/mealPrepTheme";

export default function About() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tentang mealprepHQ</Text>

      <Text style={styles.description}>
        mealprepHQ adalah aplikasi untuk mencatat resep, menjelajah resep
        dari API, dan menyimpan resep/meal plan pribadi per akun menggunakan
        Supabase (auth, sesi aman, dan proteksi data dengan RLS).
      </Text>

      <Pressable style={styles.button} onPress={() => router.back()}>
        <Text style={styles.buttonText}>Kembali</Text>
      </Pressable>

      <Pressable
        style={styles.secondaryButton}
        onPress={() => router.replace("/(app)")}
      >
        <Text style={styles.secondaryButtonText}>Ke Halaman Utama</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    backgroundColor: mealPrepTheme.background,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: mealPrepTheme.primaryDark,
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 24,
  },
  button: {
    backgroundColor: mealPrepTheme.primary,
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 12,
  },
  buttonText: {
    color: mealPrepTheme.surface,
    fontWeight: "bold",
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: mealPrepTheme.primary,
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: mealPrepTheme.primaryDark,
    fontWeight: "bold",
  },
});

import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";
import { mealPrepTheme } from "@/constants/mealPrepTheme";

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [callsign, setCallsign] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    const trimmedEmail = email.trim();
    const trimmedCallsign = callsign.trim();

    if (!trimmedEmail || !password) {
      Alert.alert("Perhatian", "Email dan kata sandi wajib diisi.");
      return;
    }

    if (isRegistering && !trimmedCallsign) {
      Alert.alert("Perhatian", "Callsign wajib diisi saat pendaftaran.");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Perhatian", "Kata sandi minimal 6 karakter.");
      return;
    }

    setLoading(true);
    try {
      if (isRegistering) {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              callsign: trimmedCallsign,
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          Alert.alert("Pendaftaran berhasil", "Selamat datang! Kamu akan masuk ke HQ.");
          router.replace("/(app)");
          return;
        }

        Alert.alert(
          "Pendaftaran berhasil",
          "Akun berhasil dibuat. Jika konfirmasi email aktif, cek email kamu. Jika sudah nonaktif, silakan masuk.",
        );
        setIsRegistering(false);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) throw error;

        if (!data.session) {
          Alert.alert(
            "Login belum berhasil",
            "Sesi tidak terbentuk. Pastikan email sudah terkonfirmasi atau matikan konfirmasi email di Supabase, lalu coba lagi.",
          );
          return;
        }

        router.replace("/(app)");
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan autentikasi.";
      Alert.alert("Autentikasi gagal", message);
      console.error("Auth error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.brandRow}>
        <View style={styles.brandMark}>
          <Ionicons name="restaurant" size={25} color={mealPrepTheme.surface} />
        </View>
        <View>
          <Text style={styles.brandName}>mealprepHQ</Text>
          <Text style={styles.brandTagline}>
            Rencanakan menu, siapkan bekal.
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.eyebrow}>
          {isRegistering ? "MULAI PERJALANAN SEHAT" : "SELAMAT DATANG KEMBALI"}
        </Text>
        <Text style={styles.title}>
          {isRegistering ? "Buat akun mealprepHQ" : "Masuk ke akunmu"}
        </Text>
        <Text style={styles.subtitle}>
          {isRegistering
            ? "Simpan resep dan rencana makanmu dalam satu tempat."
            : "Lanjutkan mengatur resep dan meal plan pribadimu."}
        </Text>

        {isRegistering && (
          <View style={styles.field}>
            <Text style={styles.label}>Nama tampilan</Text>
            <View style={styles.inputWrap}>
              <Ionicons
                name="person-outline"
                size={19}
                color={mealPrepTheme.muted}
              />
              <TextInput
                style={styles.input}
                placeholder="Contoh: ChefNusantara"
                placeholderTextColor={mealPrepTheme.muted}
                value={callsign}
                onChangeText={setCallsign}
                autoCapitalize="words"
                autoCorrect={false}
                accessibilityLabel="Nama tampilan"
              />
            </View>
          </View>
        )}

        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <View style={styles.inputWrap}>
            <Ionicons
              name="mail-outline"
              size={19}
              color={mealPrepTheme.muted}
            />
            <TextInput
              style={styles.input}
              placeholder="nama@email.com"
              placeholderTextColor={mealPrepTheme.muted}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
              accessibilityLabel="Email"
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Kata sandi</Text>
          <View style={styles.inputWrap}>
            <Ionicons
              name="lock-closed-outline"
              size={19}
              color={mealPrepTheme.muted}
            />
            <TextInput
              style={styles.input}
              placeholder="Minimal 6 karakter"
              placeholderTextColor={mealPrepTheme.muted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              accessibilityLabel="Kata sandi"
            />
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          style={[styles.primaryButton, loading && styles.buttonDisabled]}
          onPress={handleAuth}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={mealPrepTheme.surface} />
          ) : (
            <>
              <Text style={styles.primaryButtonText}>
                {isRegistering ? "Buat akun" : "Masuk"}
              </Text>
              <Ionicons
                name="arrow-forward"
                size={18}
                color={mealPrepTheme.surface}
              />
            </>
          )}
        </Pressable>

        <View style={styles.switchRow}>
          <Text style={styles.switchPrompt}>
            {isRegistering ? "Sudah punya akun?" : "Belum punya akun?"}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setIsRegistering((current) => !current)}
            disabled={loading}
          >
            <Text style={styles.linkButtonText}>
              {isRegistering ? "Masuk" : "Daftar"}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.footer}>
        <Ionicons
          name="heart-outline"
          size={15}
          color={mealPrepTheme.primary}
        />
        <Text style={styles.footerText}>Rencanakan menu, makan lebih baik.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 22,
    paddingVertical: 28,
    backgroundColor: mealPrepTheme.background,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginBottom: 24,
  },
  brandMark: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: mealPrepTheme.primary,
  },
  brandName: {
    color: mealPrepTheme.primaryDark,
    fontSize: 20,
    fontWeight: "800",
  },
  brandTagline: {
    color: mealPrepTheme.muted,
    fontSize: 11,
    marginTop: 2,
  },
  card: {
    borderRadius: 22,
    backgroundColor: mealPrepTheme.surface,
    padding: 21,
    shadowColor: mealPrepTheme.primaryDark,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 3,
  },
  eyebrow: {
    color: mealPrepTheme.primary,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  title: {
    color: mealPrepTheme.text,
    fontSize: 25,
    fontWeight: "800",
  },
  subtitle: {
    color: mealPrepTheme.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 22,
  },
  label: {
    color: mealPrepTheme.text,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 7,
  },
  field: {
    marginBottom: 15,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    borderRadius: 13,
    backgroundColor: mealPrepTheme.background,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    minHeight: 48,
    color: mealPrepTheme.text,
    fontSize: 14,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 13,
    backgroundColor: mealPrepTheme.primary,
    marginTop: 5,
    padding: 15,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: mealPrepTheme.surface,
    fontSize: 14,
    fontWeight: "800",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    marginTop: 19,
  },
  linkButtonText: {
    color: mealPrepTheme.primary,
    fontSize: 13,
    fontWeight: "800",
  },
  switchPrompt: {
    color: mealPrepTheme.muted,
    fontSize: 13,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 20,
  },
  footerText: {
    color: mealPrepTheme.muted,
    fontSize: 11,
  },
});

import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  CameraView,
  useCameraPermissions,
  type CameraCapturedPicture,
  type CameraType,
} from "expo-camera";
import { useIsFocused, useRouter } from "expo-router";
import { addRecipe } from "@/data/recipes";
import { mealPrepTheme } from "@/constants/mealPrepTheme";

export default function MealCamera() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back");
  const [photo, setPhoto] = useState<CameraCapturedPicture | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [recipeName, setRecipeName] = useState("");
  const [ingredientsText, setIngredientsText] = useState("");
  const [stepsText, setStepsText] = useState("");
  const [cookingTime, setCookingTime] = useState("15");
  const [savingRecipe, setSavingRecipe] = useState(false);

  async function takePhoto() {
    if (!cameraRef.current || capturing) return;

    setCapturing(true);
    try {
      const picture = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      if (picture) {
        setPhoto(picture);
      }
    } catch (error) {
      Alert.alert(
        "Gagal mengambil foto",
        error instanceof Error ? error.message : "Terjadi kesalahan kamera."
      );
    } finally {
      setCapturing(false);
    }
  }

  function saveRecipeFromPhoto() {
    const name = recipeName.trim();
    const ingredients = ingredientsText
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
    const steps = stepsText
      .split(/\r?\n/)
      .map((step) => step.trim())
      .filter(Boolean);
    const time = Number.parseInt(cookingTime, 10);

    if (!name || ingredients.length === 0 || steps.length === 0) {
      Alert.alert(
        "Lengkapi resep",
        "Isi nama resep, minimal satu bahan, dan minimal satu langkah memasak.",
      );
      return;
    }

    if (!Number.isFinite(time) || time < 1) {
      Alert.alert("Waktu tidak valid", "Masukkan waktu memasak minimal 1 menit.");
      return;
    }

    setSavingRecipe(true);
    try {
      const savedRecipe = addRecipe(name, {
        image: photo?.uri,
        ingredients,
        steps,
        time,
      });
      router.replace({
        pathname: "/(app)/recipe/[id]",
        params: { id: savedRecipe.id },
      });
    } catch (error) {
      Alert.alert(
        "Gagal menyimpan resep",
        error instanceof Error ? error.message : "Terjadi kesalahan.",
      );
    } finally {
      setSavingRecipe(false);
    }
  }

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={mealPrepTheme.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <View style={styles.permissionIcon}>
          <Ionicons
            name="camera-outline"
            size={32}
            color={mealPrepTheme.primary}
          />
        </View>
        <Text style={styles.heading}>Kamera mealprepHQ</Text>
        <Text style={styles.message}>
          Izinkan kamera untuk memotret makanan dan menambahkannya sebagai resep.
        </Text>
        <Pressable
          style={[styles.primaryButton, styles.permissionPrimaryButton]}
          onPress={requestPermission}
        >
          <Ionicons name="camera-outline" size={19} color={mealPrepTheme.surface} />
          <Text style={styles.primaryButtonText}>Aktifkan kamera</Text>
        </Pressable>
        <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Tutup</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {photo ? (
        <View style={styles.photoFlow}>
          <ScrollView
            contentContainerStyle={styles.photoContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Image source={{ uri: photo.uri }} style={styles.preview} />
            <Text style={styles.formHeading}>Simpan sebagai resep</Text>
            <Text style={styles.fieldLabel}>Nama resep</Text>
            <TextInput
              style={styles.recipeInput}
              placeholder="Contoh: Salad ayam"
              placeholderTextColor={mealPrepTheme.muted}
              value={recipeName}
              onChangeText={setRecipeName}
              returnKeyType="next"
            />
            <Text style={styles.fieldLabel}>Bahan-bahan (satu per baris)</Text>
            <TextInput
              style={[styles.recipeInput, styles.multilineInput]}
              placeholder={"200 g ayam\n1 buah alpukat"}
              placeholderTextColor={mealPrepTheme.muted}
              value={ingredientsText}
              onChangeText={setIngredientsText}
              multiline
              textAlignVertical="top"
            />
            <Text style={styles.fieldLabel}>Cara membuat (satu langkah per baris)</Text>
            <TextInput
              style={[styles.recipeInput, styles.multilineInput]}
              placeholder={"Panggang ayam sampai matang.\nSusun bersama sayuran."}
              placeholderTextColor={mealPrepTheme.muted}
              value={stepsText}
              onChangeText={setStepsText}
              multiline
              textAlignVertical="top"
            />
            <Text style={styles.fieldLabel}>Waktu memasak (menit)</Text>
            <TextInput
              style={styles.recipeInput}
              value={cookingTime}
              onChangeText={setCookingTime}
              keyboardType="number-pad"
              maxLength={3}
            />
            <View style={styles.photoNote}>
              <Ionicons
                name="information-circle-outline"
                size={19}
                color={mealPrepTheme.primary}
              />
              <Text style={styles.photoNoteText}>
                Resep masuk ke daftar lokal; foto memakai cache aplikasi.
              </Text>
            </View>
          </ScrollView>
          <View style={styles.actions}>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => {
                setPhoto(null);
                setRecipeName("");
                setIngredientsText("");
                setStepsText("");
              }}
            >
              <Ionicons
                name="refresh-outline"
                size={19}
                color={mealPrepTheme.primary}
              />
              <Text style={styles.secondaryButtonText}>Foto ulang</Text>
            </Pressable>
            <Pressable
              style={[styles.primaryButton, savingRecipe && styles.disabledButton]}
              onPress={saveRecipeFromPhoto}
              disabled={savingRecipe}
            >
              {savingRecipe ? (
                <ActivityIndicator color={mealPrepTheme.surface} />
              ) : (
                <>
                  <Text style={styles.primaryButtonText}>Simpan resep</Text>
                  <Ionicons
                    name="checkmark"
                    size={19}
                    color={mealPrepTheme.surface}
                  />
                </>
              )}
            </Pressable>
          </View>
        </View>
      ) : (
        <>
          <View style={styles.intro}>
            <View style={styles.eyebrow}>
              <Ionicons
                name="leaf-outline"
                size={15}
                color={mealPrepTheme.primary}
              />
              <Text style={styles.eyebrowText}>MEALPREPHQ CAMERA</Text>
            </View>
            <Text style={styles.heading}>Foto dan simpan resep</Text>
            <Text style={styles.subheading}>
              Ambil foto makanan, tambahkan bahan dan langkah memasak, lalu simpan resepnya.
            </Text>
          </View>
          {isFocused ? (
            <View style={styles.cameraFrame}>
              <CameraView
                ref={cameraRef}
                style={styles.camera}
                facing={facing}
              />
              <View style={styles.cameraHint}>
                <Text style={styles.cameraHintText}>
                  Posisikan makanan di dalam bingkai
                </Text>
              </View>
            </View>
          ) : (
            <View style={[styles.cameraFrame, styles.cameraInactive]} />
          )}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ganti kamera"
              style={styles.sideControl}
              onPress={() =>
                setFacing((current) => (current === "back" ? "front" : "back"))
              }
            >
              <Ionicons
                name="camera-reverse-outline"
                size={24}
                color={mealPrepTheme.primary}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ambil foto makanan untuk resep"
              style={[styles.shutter, capturing && styles.disabledButton]}
              onPress={takePhoto}
              disabled={capturing}
            >
              {capturing ? (
                <ActivityIndicator color={mealPrepTheme.surface} />
              ) : (
                <Ionicons
                  name="camera"
                  size={25}
                  color={mealPrepTheme.surface}
                />
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup kamera"
              style={styles.sideControl}
              onPress={() => router.back()}
            >
              <Ionicons
                name="close"
                size={25}
                color={mealPrepTheme.primary}
              />
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: mealPrepTheme.background,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: mealPrepTheme.background,
  },
  permissionIcon: {
    width: 68,
    height: 68,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: mealPrepTheme.primaryLight,
    marginBottom: 18,
  },
  intro: {
    marginBottom: 18,
  },
  eyebrow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  eyebrowText: {
    color: mealPrepTheme.primary,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  heading: {
    color: mealPrepTheme.text,
    fontSize: 23,
    fontWeight: "bold",
    textAlign: "center",
  },
  subheading: {
    color: mealPrepTheme.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    textAlign: "center",
  },
  cameraFrame: {
    flex: 1,
    minHeight: 220,
    overflow: "hidden",
    borderRadius: 24,
    backgroundColor: mealPrepTheme.primaryDark,
  },
  cameraInactive: {
    backgroundColor: mealPrepTheme.primaryLight,
  },
  camera: {
    flex: 1,
  },
  cameraHint: {
    position: "absolute",
    right: 12,
    bottom: 12,
    left: 12,
    alignItems: "center",
    borderRadius: 14,
    backgroundColor: "rgba(43, 20, 33, 0.76)",
    padding: 10,
  },
  cameraHintText: {
    color: mealPrepTheme.surface,
    fontSize: 12,
    fontWeight: "600",
  },
  photoFlow: {
    flex: 1,
  },
  photoContent: {
    flexGrow: 1,
    paddingBottom: 8,
  },
  preview: {
    width: "100%",
    height: 210,
    resizeMode: "contain",
    backgroundColor: mealPrepTheme.primaryLight,
    borderRadius: 24,
  },
  formHeading: {
    color: mealPrepTheme.text,
    fontSize: 20,
    fontWeight: "700",
    marginTop: 16,
    marginBottom: 4,
  },
  fieldLabel: {
    color: mealPrepTheme.primaryDark,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 6,
  },
  recipeInput: {
    minHeight: 46,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    borderRadius: 12,
    backgroundColor: mealPrepTheme.surface,
    color: mealPrepTheme.text,
    fontSize: 14,
  },
  multilineInput: {
    minHeight: 84,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    gap: 14,
    paddingVertical: 18,
  },
  message: {
    color: mealPrepTheme.muted,
    fontSize: 15,
    textAlign: "center",
    marginVertical: 16,
  },
  photoNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 13,
    backgroundColor: mealPrepTheme.primaryLight,
    marginTop: 12,
    padding: 11,
  },
  photoNoteText: {
    color: mealPrepTheme.primaryDark,
    fontSize: 12,
  },
  primaryButton: {
    flex: 1,
    flexDirection: "row",
    gap: 7,
    backgroundColor: mealPrepTheme.primary,
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  permissionPrimaryButton: {
    flex: 0,
    alignSelf: "stretch",
  },
  primaryButtonText: {
    color: mealPrepTheme.surface,
    fontWeight: "bold",
  },
  secondaryButton: {
    flex: 1,
    flexDirection: "row",
    gap: 7,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
    padding: 13,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  sideControl: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: mealPrepTheme.surface,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
  },
  shutter: {
    width: 68,
    height: 68,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 34,
    borderWidth: 5,
    borderColor: mealPrepTheme.accent,
    backgroundColor: mealPrepTheme.primary,
  },
  secondaryButtonText: {
    color: mealPrepTheme.primaryDark,
    fontWeight: "bold",
  },
  disabledButton: {
    opacity: 0.65,
  },
});

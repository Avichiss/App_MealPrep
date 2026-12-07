import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  CameraView,
  useCameraPermissions,
  type CameraCapturedPicture,
  type CameraType,
} from "expo-camera";
import { useIsFocused, useRouter } from "expo-router";

export default function MealCamera() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back");
  const [photo, setPhoto] = useState<CameraCapturedPicture | null>(null);
  const [capturing, setCapturing] = useState(false);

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

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#8b5e34" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message}>
          Izin kamera diperlukan untuk memotret makanan.
        </Text>
        <Pressable style={styles.primaryButton} onPress={requestPermission}>
          <Text style={styles.primaryButtonText}>Izinkan kamera</Text>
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
        <>
          <Image source={{ uri: photo.uri }} style={styles.preview} />
          <Text style={styles.message}>
            Foto ini hanya tersimpan sementara di cache aplikasi.
          </Text>
          <View style={styles.actions}>
            <Pressable
              style={styles.primaryButton}
              onPress={() => setPhoto(null)}
            >
              <Text style={styles.primaryButtonText}>Ambil ulang</Text>
            </Pressable>
            <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
              <Text style={styles.secondaryButtonText}>Tutup</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <>
          {isFocused ? (
            <CameraView ref={cameraRef} style={styles.camera} facing={facing} />
          ) : (
            <View style={styles.camera} />
          )}
          <View style={styles.actions}>
            <Pressable
              style={styles.secondaryButton}
              onPress={() =>
                setFacing((current) => (current === "back" ? "front" : "back"))
              }
            >
              <Text style={styles.secondaryButtonText}>
                Ganti ke kamera {facing === "back" ? "depan" : "belakang"}
              </Text>
            </Pressable>
            <Pressable
              style={[styles.primaryButton, capturing && styles.disabledButton]}
              onPress={takePhoto}
              disabled={capturing}
            >
              <Text style={styles.primaryButtonText}>
                {capturing ? "Mengambil foto..." : "Ambil foto"}
              </Text>
            </Pressable>
            <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
              <Text style={styles.secondaryButtonText}>Tutup kamera</Text>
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
    backgroundColor: "#fffaf0",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "stretch",
    padding: 24,
    backgroundColor: "#fffaf0",
  },
  camera: {
    flex: 1,
    minHeight: 320,
    borderRadius: 14,
    overflow: "hidden",
  },
  preview: {
    flex: 1,
    width: "100%",
    minHeight: 320,
    resizeMode: "contain",
    backgroundColor: "#1f1f1f",
    borderRadius: 14,
  },
  actions: {
    gap: 10,
    paddingTop: 16,
  },
  message: {
    color: "#75634f",
    fontSize: 15,
    textAlign: "center",
    marginVertical: 16,
  },
  primaryButton: {
    backgroundColor: "#8b5e34",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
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
  },
  secondaryButtonText: {
    color: "#704214",
    fontWeight: "bold",
  },
  disabledButton: {
    opacity: 0.65,
  },
});

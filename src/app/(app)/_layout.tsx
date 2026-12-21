import { Stack } from "expo-router";

export default function AppLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: "Meal Prep HQ" }} />
      <Stack.Screen name="about" options={{ title: "About" }} />
      <Stack.Screen name="recipe/[id]" options={{ title: "Detail Resep" }} />
      <Stack.Screen name="camera" options={{ title: "Foto Makanan" }} />
      <Stack.Screen name="calendar" options={{ title: "Jadwal Meal Prep" }} />
      <Stack.Screen name="local" options={{ title: "Notifikasi Lokal" }} />
      <Stack.Screen name="push" options={{ title: "Remote Push" }} />
    </Stack>
  );
}

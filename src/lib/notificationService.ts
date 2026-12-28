import { isRunningInExpoGo } from "expo";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";
import { mealPrepTheme } from "@/constants/mealPrepTheme";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function setupAndroidChannel(): Promise<void> {
  if (Platform.OS !== "android" || isRunningInExpoGo()) return;

  await Notifications.setNotificationChannelAsync("meal-prep-default", {
    name: "mealprepHQ Notifications",
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: mealPrepTheme.primary,
  });
}

export async function ensurePermission(): Promise<boolean> {
  await setupAndroidChannel();
  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === "granted") return true;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === "granted";
}

export async function sendInstantNotification(): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "mealprepHQ",
      body: "Notifikasi instan dari perangkat.",
      sound: true,
      data: { screen: "/(app)/camera" },
    },
    trigger: null,
  });
}

export async function scheduleFiveSecondNotification(): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Pengingat mealprepHQ",
      body: "Notifikasi ini dijadwalkan 5 detik dari sekarang.",
      sound: true,
      data: { screen: "/(app)/calendar" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
    },
  });
}

export async function scheduleDailyReminder(
  hour = 12,
  minute = 0,
): Promise<string> {
  const Notifications = await import("expo-notifications");
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((item) => item.content.data?.promoCode === "MEALPREP")
      .map((item) =>
        Notifications.cancelScheduledNotificationAsync(item.identifier),
      ),
  );

  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Waktunya mealprepHQ!",
      body: "Siapkan bahan dan jadwalkan menu hari ini.",
      sound: true,
      data: { promoCode: "MEALPREP", screen: "/(app)/calendar" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

export async function scheduleMissionAlert(seconds = 30): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Pengingat mealprepHQ!",
      body: `Pengingat akan muncul dalam ${seconds} detik.`,
      sound: true,
      data: { screen: "/(app)/camera" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
    },
  });
}

export async function completeMissionAndCancelAlert(
  notificationId: string,
): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

export async function clearAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}

export async function registerForPushNotificationsAsync(): Promise<
  string | null
> {
  if (isRunningInExpoGo()) {
    throw new Error(
      "Remote push memerlukan development build. Notifikasi lokal tetap bisa digunakan di Expo Go.",
    );
  }
  if (!Device.isDevice) {
    throw new Error("Push token hanya bisa didapat pada perangkat fisik.");
  }

  const granted = await ensurePermission();
  if (!granted) throw new Error("Izin notifikasi ditolak.");

  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId;
  if (!projectId) {
    throw new Error(
      "Project ID EAS tidak ditemukan. Jalankan eas init atau isi extra.eas.projectId.",
    );
  }

  return (
    await Notifications.getExpoPushTokenAsync({
      projectId,
    })
  ).data;
}

type RouterLike = { push: (href: any) => void };

function normalizeAppScreen(screen: string): string {
  if (screen === "/" || screen === "") return "/(app)";
  if (screen.startsWith("/(app)/") || screen === "/(app)") return screen;
  if (screen.startsWith("/")) return `/(app)${screen}`;
  return `/(app)/${screen}`;
}

export function routeToMissionScreen(
  response: Notifications.NotificationResponse | null | undefined,
  router: RouterLike,
): void {
  if (!response) return;
  const data = response.notification.request.content.data as
    | { screen?: unknown }
    | undefined;
  const screen =
    typeof data?.screen === "string" ? normalizeAppScreen(data.screen) : "/(app)";
  router.push(screen as any);
  Notifications.clearLastNotificationResponse();
}

export async function subscribeToNotificationRouting(
  router: RouterLike,
): Promise<() => void> {
  const responseSubscription =
    Notifications.addNotificationResponseReceivedListener((response) => {
      routeToMissionScreen(response, router);
    });
  const receivedSubscription =
    Notifications.addNotificationReceivedListener((notification) => {
      console.log("Notifikasi diterima:", notification.request.content.title);
    });

  const initialResponse =
    await Notifications.getLastNotificationResponseAsync();
  if (initialResponse) routeToMissionScreen(initialResponse, router);

  return () => {
    responseSubscription.remove();
    receivedSubscription.remove();
  };
}

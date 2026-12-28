import { createClient } from "npm:@supabase/supabase-js@2.119.2";

type ReminderSetting = {
  user_id: string;
  reminder_time: string;
  time_zone: string;
  updated_at: string;
};

type ReminderDevice = {
  expo_push_token: string;
};

type ExpoTicket = {
  status: "ok" | "error";
  message?: string;
  details?: {
    error?: string;
  };
};

type ExpoPushResponse = {
  data?: ExpoTicket[];
};

type LocalClock = {
  date: string;
  time: string;
};

const EXPO_PUSH_ENDPOINT = "https://exp.host/--/api/v2/push/send";

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function getLocalClock(date: Date, timeZone: string): LocalClock {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .formatToParts(date)
    .reduce<Record<string, string>>((result, part) => {
      if (part.type !== "literal") result[part.type] = part.value;
      return result;
    }, {});

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

async function sendToDevices(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  devices: ReminderDevice[],
): Promise<void> {
  for (let offset = 0; offset < devices.length; offset += 100) {
    const batch = devices.slice(offset, offset + 100);
    const response = await fetch(EXPO_PUSH_ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(
        batch.map((device) => ({
          to: device.expo_push_token,
          sound: "default",
          title: "Waktunya mealprepHQ!",
          body: "Yuk, siapkan menu untuk besok.",
          data: { screen: "/(app)/calendar" },
        })),
      ),
    });

    if (!response.ok) {
      throw new Error(`Expo Push API mengembalikan HTTP ${response.status}.`);
    }

    const result = (await response.json()) as ExpoPushResponse;
    if (!Array.isArray(result.data) || result.data.length !== batch.length) {
      throw new Error("Respons tiket dari Expo Push API tidak valid.");
    }

    const invalidTokens: string[] = [];
    const ticketErrors: string[] = [];
    for (const [index, ticket] of result.data.entries()) {
      if (ticket.status !== "ok" && ticket.status !== "error") {
        throw new Error("Status tiket dari Expo Push API tidak valid.");
      }
      if (ticket.status === "ok") continue;

      if (ticket.details?.error === "DeviceNotRegistered") {
        invalidTokens.push(batch[index].expo_push_token);
      } else {
        ticketErrors.push(ticket.message ?? "Alasan tidak tersedia");
      }
    }

    for (const token of invalidTokens) {
      const { error } = await supabase
        .from("push_reminder_devices")
        .delete()
        .eq("user_id", userId)
        .eq("expo_push_token", token);

      if (error) throw error;
    }

    if (ticketErrors.length) {
      throw new Error(
        `Expo gagal mengirim ke ${ticketErrors.length} perangkat: ${ticketErrors.join("; ")}`,
      );
    }
  }
}

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const expectedSecret = Deno.env.get("PUSH_CRON_SECRET");
  if (
    !expectedSecret ||
    request.headers.get("x-cron-secret") !== expectedSecret
  ) {
    return jsonResponse({ error: "Unauthorized." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Supabase Edge Function secrets are not configured.");
    return jsonResponse({ error: "Server configuration is incomplete." }, 500);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: settings, error: settingsError } = await supabase
      .from("push_reminder_settings")
      .select("user_id, reminder_time, time_zone, updated_at")
      .eq("enabled", true);

    if (settingsError) throw settingsError;

    let sentUsers = 0;
    let failedUsers = 0;
    const now = new Date();

    for (const setting of (settings ?? []) as ReminderSetting[]) {
      try {
        const localNow = getLocalClock(now, setting.time_zone);
        const reminderTime = setting.reminder_time.slice(0, 5);
        if (localNow.time < reminderTime) continue;

        const updatedLocal = getLocalClock(
          new Date(setting.updated_at),
          setting.time_zone,
        );
        if (
          updatedLocal.date === localNow.date &&
          updatedLocal.time > reminderTime
        ) {
          continue;
        }

        const { data: existingDelivery, error: deliveryError } = await supabase
          .from("push_reminder_delivery_log")
          .select("sent_on")
          .eq("user_id", setting.user_id)
          .eq("sent_on", localNow.date)
          .maybeSingle();

        if (deliveryError) throw deliveryError;
        if (existingDelivery) continue;

        const { data: devices, error: devicesError } = await supabase
          .from("push_reminder_devices")
          .select("expo_push_token")
          .eq("user_id", setting.user_id);

        if (devicesError) throw devicesError;
        if (!devices?.length) continue;

        await sendToDevices(supabase, setting.user_id, devices);

        const { error: logError } = await supabase
          .from("push_reminder_delivery_log")
          .insert({ user_id: setting.user_id, sent_on: localNow.date });

        if (logError) throw logError;
        sentUsers += 1;
      } catch (error) {
        failedUsers += 1;
        console.error("Gagal mengirim pengingat harian:", error);
      }
    }

    return jsonResponse({ ok: failedUsers === 0, sentUsers, failedUsers });
  } catch (error) {
    console.error("Gagal memproses pengingat harian:", error);
    return jsonResponse({ error: "Gagal memproses pengingat harian." }, 500);
  }
});

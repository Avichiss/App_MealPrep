import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { mealPrepTheme } from "@/constants/mealPrepTheme";

const hiddenScreenOptions = {
  href: null,
  tabBarStyle: { display: "none" as const },
};

export default function AppLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: mealPrepTheme.primary,
        tabBarInactiveTintColor: mealPrepTheme.muted,
        tabBarStyle: {
          height: 66,
          paddingTop: 7,
          paddingBottom: 7,
          borderTopColor: mealPrepTheme.border,
          backgroundColor: mealPrepTheme.surface,
          elevation: 12,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "700",
        },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Beranda",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "home" : "home-outline"}
              size={size}
              color={typeof color === "string" ? color : mealPrepTheme.primary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="recipes"
        options={{
          title: "Menu",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "restaurant" : "restaurant-outline"}
              size={size}
              color={typeof color === "string" ? color : mealPrepTheme.primary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: "Jadwal",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "calendar" : "calendar-outline"}
              size={size}
              color={typeof color === "string" ? color : mealPrepTheme.primary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "person" : "person-outline"}
              size={size}
              color={typeof color === "string" ? color : mealPrepTheme.primary}
            />
          ),
        }}
      />
      <Tabs.Screen name="camera" options={hiddenScreenOptions} />
      <Tabs.Screen name="recipe/[id]" options={hiddenScreenOptions} />
      <Tabs.Screen name="recipe/notes" options={hiddenScreenOptions} />
      <Tabs.Screen name="about" options={hiddenScreenOptions} />
      <Tabs.Screen name="local" options={hiddenScreenOptions} />
      <Tabs.Screen name="push" options={hiddenScreenOptions} />
      <Tabs.Screen name="notifications" options={hiddenScreenOptions} />
      <Tabs.Screen name="Location" options={hiddenScreenOptions} />
    </Tabs>
  );
}

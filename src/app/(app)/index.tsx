import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { addRecipe, getRecipes, loadRecipes, type Recipe } from "@/data/recipes";
import { getApiRecipes } from "@/data/mealApi";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { mealPrepTheme } from "@/constants/mealPrepTheme";

type CloudRecipe = {
  id: string;
  user_id: string;
  name: string;
  time: number;
  category: string | null;
  is_cooked: boolean;
  created_at?: string;
};

const PAGE_SIZE = 10;

export default function Index() {
  const router = useRouter();
  const { user } = useAuth();

  const [rahasia, setNama] = useState("");
  const [recipes, setRecipes] = useState<Recipe[]>(getRecipes());
  const [showRecipes, setShowRecipes] = useState(true);
  const [showLocalForm, setShowLocalForm] = useState(false);
  const [showCloudManager, setShowCloudManager] = useState(false);
  const [apiRecipes, setApiRecipes] = useState<Recipe[]>([]);
  const [loadingApi, setLoadingApi] = useState(true);
  const [apiError, setApiError] = useState("");

  const [cloudRecipes, setCloudRecipes] = useState<CloudRecipe[]>([]);
  const [cloudName, setCloudName] = useState("");
  const [cloudTime, setCloudTime] = useState("15");
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudRefreshing, setCloudRefreshing] = useState(false);
  const [cloudError, setCloudError] = useState("");
  const [cloudPage, setCloudPage] = useState(1);
  const [cloudTotalCount, setCloudTotalCount] = useState(0);

  const callsign =
    (user?.user_metadata?.callsign as string | undefined) ||
    user?.email ||
    "Chef";

  const cloudTotalPages = Math.max(1, Math.ceil(cloudTotalCount / PAGE_SIZE));

  useFocusEffect(
    useCallback(() => {
      loadRecipes().then(setRecipes);
    }, []),
  );

  const loadCloudRecipes = useCallback(
    async (pageNum: number = cloudPage) => {
      if (!user) return;
      setCloudError("");
      const from = (pageNum - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      const { data, error, count } = await supabase
        .from("user_recipes")
        .select("*", { count: "exact" })
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .range(from, to);

      if (error) {
        setCloudError(error.message);
        return;
      }

      setCloudRecipes((data as CloudRecipe[]) ?? []);
      setCloudTotalCount(count ?? 0);
    },
    [user, cloudPage],
  );

  useEffect(() => {
    const loadApiRecipes = async () => {
      try {
        const data = await getApiRecipes("chicken");
        setApiRecipes(data);
      } catch (err) {
        setApiError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoadingApi(false);
      }
    };

    loadApiRecipes();
  }, []);

  useEffect(() => {
    const init = async () => {
      setCloudLoading(true);
      try {
        await loadCloudRecipes(cloudPage);
      } finally {
        setCloudLoading(false);
      }
    };
    init();
  }, [loadCloudRecipes, cloudPage]);

  const onRefreshCloud = async () => {
    setCloudRefreshing(true);
    try {
      await loadCloudRecipes(cloudPage);
    } finally {
      setCloudRefreshing(false);
    }
  };

  function handleSaveLocal() {
    const namaBersih = rahasia.trim();

    if (!namaBersih) {
      Alert.alert("Perhatian", "Nama resep tidak boleh kosong.");
      return;
    }

    const addedRecipe = addRecipe(namaBersih);

    if (!addedRecipe) {
      Alert.alert("Perhatian", "Nama resep tidak valid.");
      return;
    }

    setRecipes(getRecipes());
    setNama("");
  }

  const handleAddCloudRecipe = async () => {
    const name = cloudName.trim();
    const time = Number.parseInt(cloudTime, 10) || 15;
    if (!name || !user) {
      Alert.alert("Perhatian", "Nama resep cloud tidak boleh kosong.");
      return;
    }

    setCloudLoading(true);
    setCloudError("");
    setCloudName("");

    const { error } = await supabase
      .from("user_recipes")
      .insert({ user_id: user.id, name, time, is_cooked: false });

    if (error) {
      setCloudName(name);
      setCloudError(error.message);
      Alert.alert("Gagal menyimpan", error.message);
      setCloudLoading(false);
      return;
    }

    const targetPage = 1;
    setCloudPage(targetPage);
    await loadCloudRecipes(targetPage);
    setCloudLoading(false);
  };

  const handleToggleCooked = async (recipe: CloudRecipe) => {
    const nextValue = !recipe.is_cooked;
    setCloudRecipes((prev) =>
      prev.map((r) => (r.id === recipe.id ? { ...r, is_cooked: nextValue } : r)),
    );

    const { error } = await supabase
      .from("user_recipes")
      .update({ is_cooked: nextValue })
      .eq("id", recipe.id)
      .eq("user_id", user?.id ?? "");

    if (error) {
      setCloudRecipes((prev) =>
        prev.map((r) =>
          r.id === recipe.id ? { ...r, is_cooked: recipe.is_cooked } : r,
        ),
      );
      Alert.alert("Gagal memperbarui", error.message);
    }
  };

  const handleDeleteCloudRecipe = async (id: string) => {
    const previous = cloudRecipes;
    setCloudRecipes((prev) => prev.filter((r) => r.id !== id));

    const { error } = await supabase
      .from("user_recipes")
      .delete()
      .eq("id", id)
      .eq("user_id", user?.id ?? "");

    if (error) {
      setCloudRecipes(previous);
      Alert.alert("Gagal menghapus", error.message);
      return;
    }

    const nextPage =
      previous.length === 1 && cloudPage > 1 ? cloudPage - 1 : cloudPage;
    setCloudPage(nextPage);
    await loadCloudRecipes(nextPage);
  };

  const formattedDate = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const featuredRecipes = apiRecipes.length > 0 ? apiRecipes.slice(0, 6) : recipes;

  return (
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={cloudRefreshing}
            onRefresh={onRefreshCloud}
            tintColor={mealPrepTheme.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <View style={styles.brand}>
            <View style={styles.brandMark}>
              <Ionicons
                name="restaurant"
                size={23}
                color={mealPrepTheme.surface}
              />
            </View>
            <View>
              <Text style={styles.brandName}>mealprepHQ</Text>
              <Text style={styles.brandTagline}>
                Rencanakan menu, siapkan bekal.
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buka profil"
            style={styles.profileButton}
            onPress={() => router.push("/(app)/profile")}
          >
            <Text style={styles.profileInitial}>
              {callsign.trim().charAt(0).toUpperCase() || "M"}
            </Text>
          </Pressable>
        </View>

        <Text style={styles.todayLabel}>{formattedDate}</Text>
        <Text style={styles.greeting}>Halo, {callsign} 👋</Text>
        <Text style={styles.greetingCaption}>
          Siap menyiapkan menu yang lebih sehat?
        </Text>

        <View style={styles.heroCard}>
          <View style={styles.heroDecoration} />
          <View style={styles.heroCopy}>
            <Text style={styles.heroEyebrow}>RENCANA MAKANMU</Text>
            <Text style={styles.heroTitle}>
              Menu siap, waktu memasak lebih santai.
            </Text>
            <Text style={styles.heroDescription}>
              Susun menu dan jadwal meal prep langsung dari kalender.
            </Text>
            <Pressable
              style={styles.heroButton}
              onPress={() => router.push("/(app)/calendar")}
            >
              <Text style={styles.heroButtonText}>Jadwalkan meal prep</Text>
              <Ionicons
                name="arrow-forward"
                size={17}
                color={mealPrepTheme.primaryDark}
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Aksi cepat</Text>
            <Text style={styles.sectionCaption}>Mulai persiapanmu dari sini</Text>
          </View>
        </View>
        <View style={styles.quickActions}>
          <Pressable
            style={styles.quickActionCard}
            onPress={() => router.push("/(app)/camera")}
          >
            <View style={[styles.quickActionIcon, styles.cameraIcon]}>
              <Ionicons
                name="camera-outline"
                size={23}
                color={mealPrepTheme.primary}
              />
            </View>
            <Text style={styles.quickActionTitle}>Foto makanan</Text>
            <Text style={styles.quickActionCaption}>Foto & tambah resep</Text>
            <Ionicons
              name="arrow-forward"
              size={17}
              color={mealPrepTheme.primary}
              style={styles.quickActionArrow}
            />
          </Pressable>
          <Pressable
            style={styles.quickActionCard}
            onPress={() => router.push("/(app)/calendar")}
          >
            <View style={[styles.quickActionIcon, styles.calendarIcon]}>
              <Ionicons
                name="calendar-outline"
                size={23}
                color={mealPrepTheme.primary}
              />
            </View>
            <Text style={styles.quickActionTitle}>Jadwal masak</Text>
            <Text style={styles.quickActionCaption}>Simpan ke kalender</Text>
            <Ionicons
              name="arrow-forward"
              size={17}
              color={mealPrepTheme.primary}
              style={styles.quickActionArrow}
            />
          </Pressable>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Pengingat & notifikasi</Text>
            <Text style={styles.sectionCaption}>
              Biar jadwal memasakmu tidak terlewat
            </Text>
          </View>
        </View>
        <View style={styles.quickActions}>
          <Pressable
            style={styles.quickActionCard}
            onPress={() => router.push("/(app)/notifications")}
          >
            <View style={[styles.quickActionIcon, styles.calendarIcon]}>
              <Ionicons
                name="notifications-outline"
                size={23}
                color={mealPrepTheme.primary}
              />
            </View>
            <Text style={styles.quickActionTitle}>Pengingat masakan</Text>
            <Text style={styles.quickActionCaption}>
              Atur jadwal harian dan timer resep
            </Text>
            <Ionicons
              name="arrow-forward"
              size={17}
              color={mealPrepTheme.primary}
              style={styles.quickActionArrow}
            />
          </Pressable>
          <Pressable
            style={styles.quickActionCard}
            onPress={() => router.push("/(app)/push")}
          >
            <View style={[styles.quickActionIcon, styles.cameraIcon]}>
              <Ionicons
                name="paper-plane-outline"
                size={22}
                color={mealPrepTheme.primary}
              />
            </View>
            <Text style={styles.quickActionTitle}>Notifikasi perangkat</Text>
            <Text style={styles.quickActionCaption}>
              Kelola notifikasi di perangkatmu
            </Text>
            <Ionicons
              name="arrow-forward"
              size={17}
              color={mealPrepTheme.primary}
              style={styles.quickActionArrow}
            />
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{recipes.length}</Text>
            <Text style={styles.statLabel}>Resep lokal</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{cloudTotalCount}</Text>
            <Text style={styles.statLabel}>Resep tersimpan</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Inspirasi resep</Text>
            <Text style={styles.sectionCaption}>
              Pilih menu untuk melihat detailnya
            </Text>
          </View>
        </View>
        {loadingApi && (
          <ActivityIndicator
            size="small"
            color={mealPrepTheme.primary}
            style={styles.inlineLoader}
          />
        )}
        {apiError !== "" && <Text style={styles.errorText}>{apiError}</Text>}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.recipeCarousel}
        >
          {featuredRecipes.map((recipe) => (
            <Pressable
              key={recipe.id}
              style={styles.featuredRecipeCard}
              onPress={() =>
                router.push({
                  pathname: "/(app)/recipe/[id]",
                  params: { id: recipe.id },
                })
              }
            >
              {recipe.image ? (
                <Image
                  source={{ uri: recipe.image }}
                  style={styles.featuredRecipeImage}
                />
              ) : (
                <View style={styles.featuredRecipePlaceholder}>
                  <Ionicons
                    name="restaurant-outline"
                    size={32}
                    color={mealPrepTheme.primary}
                  />
                </View>
              )}
              <View style={styles.featuredRecipeCopy}>
                <Text style={styles.featuredRecipeName} numberOfLines={1}>
                  {recipe.name}
                </Text>
                <Text style={styles.featuredRecipeMeta} numberOfLines={1}>
                  {recipe.category || `${recipe.time} menit`}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Resep lokal</Text>
            <Text style={styles.sectionCaption}>
              {recipes.length} resep tersimpan di perangkat
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            style={styles.textAction}
            onPress={() => setShowLocalForm((visible) => !visible)}
          >
            <Ionicons
              name={showLocalForm ? "close" : "add"}
              size={18}
              color={mealPrepTheme.primary}
            />
            <Text style={styles.textActionLabel}>
              {showLocalForm ? "Tutup" : "Tambah"}
            </Text>
          </Pressable>
        </View>

        {showLocalForm && (
          <View style={styles.formCard}>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Nasi Goreng"
              placeholderTextColor={mealPrepTheme.muted}
              value={rahasia}
              onChangeText={setNama}
              returnKeyType="done"
              onSubmitEditing={handleSaveLocal}
            />
            <Pressable style={styles.primaryButton} onPress={handleSaveLocal}>
              <Text style={styles.primaryButtonText}>Simpan resep</Text>
            </Pressable>
          </View>
        )}

        {recipes.length > 0 && (
          <View style={styles.localRecipeList}>
            {recipes.slice(0, showRecipes ? recipes.length : 2).map((recipe) => (
              <Pressable
                key={recipe.id}
                style={styles.localRecipeCard}
                onPress={() =>
                  router.push({
                    pathname: "/(app)/recipe/[id]",
                    params: { id: recipe.id },
                  })
                }
              >
                <View style={styles.localRecipeIcon}>
                  <Ionicons
                    name="restaurant-outline"
                    size={19}
                    color={mealPrepTheme.primary}
                  />
                </View>
                <View style={styles.localRecipeCopy}>
                  <Text style={styles.localRecipeName} numberOfLines={1}>
                    {recipe.name}
                  </Text>
                  <Text style={styles.localRecipeMeta} numberOfLines={1}>
                    {recipe.category ? `${recipe.category} · ` : ""}
                    {recipe.time} menit
                  </Text>
                  {recipe.description && (
                    <Text
                      style={styles.localRecipeDescription}
                      numberOfLines={2}
                    >
                      {recipe.description}
                    </Text>
                  )}
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={17}
                  color={mealPrepTheme.muted}
                />
              </Pressable>
            ))}
            {recipes.length > 2 && (
              <Pressable
                style={styles.showMoreButton}
                onPress={() => setShowRecipes((visible) => !visible)}
              >
                <Text style={styles.showMoreText}>
                  {showRecipes ? "Tampilkan lebih sedikit" : "Lihat semua resep"}
                </Text>
              </Pressable>
            )}
          </View>
        )}

        <View style={styles.cloudSection}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showCloudManager }}
            style={styles.cloudSectionHeader}
            onPress={() => setShowCloudManager((visible) => !visible)}
          >
            <View style={styles.cloudIcon}>
              <Ionicons
                name="cloud-outline"
                size={21}
                color={mealPrepTheme.primary}
              />
            </View>
            <View style={styles.cloudHeaderCopy}>
              <Text style={styles.cloudTitle}>Resep cloud</Text>
              <Text style={styles.cloudCaption}>
                Tersimpan di akun Supabase · {cloudTotalCount} resep
              </Text>
            </View>
            <Ionicons
              name={showCloudManager ? "chevron-up" : "chevron-down"}
              size={19}
              color={mealPrepTheme.muted}
            />
          </Pressable>

          {showCloudManager && (
            <View style={styles.cloudManager}>
              <Text style={styles.cloudDescription}>
                Tambahkan resep ke akunmu, tandai yang sudah dimasak, atau hapus
                resep yang tidak diperlukan.
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Nama resep"
                placeholderTextColor={mealPrepTheme.muted}
                value={cloudName}
                onChangeText={setCloudName}
              />
              <TextInput
                style={styles.input}
                placeholder="Waktu memasak (menit)"
                placeholderTextColor={mealPrepTheme.muted}
                value={cloudTime}
                onChangeText={setCloudTime}
                keyboardType="number-pad"
              />
              <Pressable
                style={[
                  styles.primaryButton,
                  cloudLoading && styles.buttonDisabled,
                ]}
                onPress={handleAddCloudRecipe}
                disabled={cloudLoading}
              >
                <Text style={styles.primaryButtonText}>
                  {cloudLoading ? "Menyimpan..." : "Simpan ke cloud"}
                </Text>
              </Pressable>

              {cloudError !== "" && (
                <Text style={styles.errorText}>{cloudError}</Text>
              )}
              {cloudLoading && cloudRecipes.length === 0 ? (
                <ActivityIndicator
                  size="small"
                  color={mealPrepTheme.primary}
                  style={styles.inlineLoader}
                />
              ) : (
                <>
                  {cloudRecipes.map((recipe) => (
                    <View key={recipe.id} style={styles.cloudRecipeCard}>
                      <Pressable
                        style={styles.cloudRecipeMain}
                        onPress={() => handleToggleCooked(recipe)}
                      >
                        <Text style={styles.cloudRecipeName}>
                          {recipe.name}
                        </Text>
                        <Text style={styles.cloudRecipeMeta}>
                          {recipe.time} menit ·{" "}
                          {recipe.is_cooked ? "Sudah dimasak" : "Belum dimasak"}
                        </Text>
                      </Pressable>
                      <View style={styles.rowActions}>
                        <Pressable
                          style={styles.smallAction}
                          onPress={() => handleToggleCooked(recipe)}
                        >
                          <Text style={styles.detailLink}>
                            {recipe.is_cooked ? "Belum dimasak" : "Selesai"}
                          </Text>
                        </Pressable>
                        <Pressable
                          style={styles.smallAction}
                          onPress={() => handleDeleteCloudRecipe(recipe.id)}
                        >
                          <Text style={styles.deleteLink}>Hapus</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}

                  <View style={styles.paginationRow}>
                    <Pressable
                      style={[
                        styles.paginationButton,
                        (cloudPage <= 1 || cloudLoading) &&
                          styles.buttonDisabled,
                      ]}
                      onPress={() => setCloudPage((page) => Math.max(1, page - 1))}
                      disabled={cloudPage <= 1 || cloudLoading}
                    >
                      <Ionicons
                        name="chevron-back"
                        size={17}
                        color={mealPrepTheme.primary}
                      />
                    </Pressable>
                    <Text style={styles.pageInfo}>
                      Halaman {cloudPage} dari {cloudTotalPages}
                    </Text>
                    <Pressable
                      style={[
                        styles.paginationButton,
                        (cloudPage >= cloudTotalPages || cloudLoading) &&
                          styles.buttonDisabled,
                      ]}
                      onPress={() =>
                        setCloudPage((page) =>
                          Math.min(cloudTotalPages, page + 1),
                        )
                      }
                      disabled={cloudPage >= cloudTotalPages || cloudLoading}
                    >
                      <Ionicons
                        name="chevron-forward"
                        size={17}
                        color={mealPrepTheme.primary}
                      />
                    </Pressable>
                  </View>
                </>
              )}
            </View>
          )}
        </View>

        <View style={styles.footerLinks}>
          <Pressable
            style={styles.footerLink}
            onPress={() => router.push("/(app)/about")}
          >
            <Ionicons
              name="information-circle-outline"
              size={19}
              color={mealPrepTheme.muted}
            />
            <Text style={styles.footerLinkText}>Tentang mealprepHQ</Text>
          </Pressable>
        </View>
      </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 36,
    backgroundColor: mealPrepTheme.background,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  brandMark: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: mealPrepTheme.primary,
  },
  brandName: {
    color: mealPrepTheme.text,
    fontSize: 19,
    fontWeight: "bold",
  },
  brandTagline: {
    color: mealPrepTheme.muted,
    fontSize: 11,
    marginTop: 2,
  },
  profileButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 21,
    backgroundColor: mealPrepTheme.accent,
  },
  profileInitial: {
    color: mealPrepTheme.primaryDark,
    fontSize: 17,
    fontWeight: "bold",
  },
  todayLabel: {
    color: mealPrepTheme.primary,
    fontSize: 13,
    fontWeight: "600",
  },
  greeting: {
    color: mealPrepTheme.text,
    fontSize: 27,
    fontWeight: "bold",
    marginTop: 5,
  },
  greetingCaption: {
    color: mealPrepTheme.muted,
    fontSize: 14,
    marginTop: 5,
    marginBottom: 20,
  },
  heroCard: {
    minHeight: 236,
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: 25,
    backgroundColor: mealPrepTheme.primaryDark,
    marginBottom: 26,
    padding: 22,
  },
  heroDecoration: {
    position: "absolute",
    width: 185,
    height: 185,
    right: -72,
    top: -70,
    borderRadius: 100,
    backgroundColor: mealPrepTheme.primary,
    opacity: 0.75,
  },
  heroCopy: {
    maxWidth: 300,
  },
  heroEyebrow: {
    color: mealPrepTheme.accent,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.1,
  },
  heroTitle: {
    color: mealPrepTheme.surface,
    fontSize: 24,
    fontWeight: "bold",
    lineHeight: 30,
    marginTop: 10,
  },
  heroDescription: {
    color: mealPrepTheme.primaryLight,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
    marginBottom: 17,
  },
  heroButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    borderRadius: 20,
    backgroundColor: mealPrepTheme.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  heroButtonText: {
    color: mealPrepTheme.primaryDark,
    fontSize: 12,
    fontWeight: "700",
  },
  sectionTitle: {
    color: mealPrepTheme.text,
    fontSize: 19,
    fontWeight: "700",
  },
  sectionCaption: {
    color: mealPrepTheme.muted,
    fontSize: 12,
    marginTop: 3,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 13,
    flexShrink: 1,
  },
  quickActions: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 13,
  },
  quickActionCard: {
    flex: 1,
    minHeight: 150,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
    padding: 14,
    elevation: 1,
  },
  quickActionIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    marginBottom: 15,
  },
  cameraIcon: {
    backgroundColor: mealPrepTheme.primaryLight,
  },
  calendarIcon: {
    backgroundColor: mealPrepTheme.primaryLight,
  },
  quickActionTitle: {
    color: mealPrepTheme.text,
    fontSize: 15,
    fontWeight: "700",
  },
  quickActionCaption: {
    color: mealPrepTheme.muted,
    fontSize: 11,
    marginTop: 5,
  },
  quickActionArrow: {
    position: "absolute",
    right: 14,
    bottom: 14,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 25,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: mealPrepTheme.surface,
    padding: 15,
  },
  statValue: {
    color: mealPrepTheme.primary,
    fontSize: 22,
    fontWeight: "bold",
  },
  statLabel: {
    color: mealPrepTheme.muted,
    fontSize: 12,
    marginTop: 3,
  },
  inlineLoader: {
    marginVertical: 12,
  },
  errorText: {
    color: mealPrepTheme.danger,
    fontSize: 13,
    marginBottom: 10,
  },
  recipeCarousel: {
    gap: 12,
    paddingRight: 20,
    paddingBottom: 4,
  },
  featuredRecipeCard: {
    width: 195,
    overflow: "hidden",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
    marginBottom: 24,
  },
  featuredRecipeImage: {
    width: "100%",
    height: 122,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  featuredRecipePlaceholder: {
    height: 122,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: mealPrepTheme.primaryLight,
  },
  featuredRecipeCopy: {
    padding: 12,
  },
  featuredRecipeName: {
    color: mealPrepTheme.text,
    fontSize: 14,
    fontWeight: "700",
  },
  featuredRecipeMeta: {
    color: mealPrepTheme.muted,
    fontSize: 11,
    marginTop: 4,
  },
  textAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 16,
    backgroundColor: mealPrepTheme.primaryLight,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  textActionLabel: {
    color: mealPrepTheme.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  formCard: {
    borderRadius: 17,
    backgroundColor: mealPrepTheme.surface,
    marginBottom: 13,
    padding: 14,
  },
  input: {
    color: mealPrepTheme.text,
    backgroundColor: mealPrepTheme.background,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    marginBottom: 10,
  },
  primaryButton: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: mealPrepTheme.primary,
    padding: 13,
  },
  primaryButtonText: {
    color: mealPrepTheme.surface,
    fontSize: 14,
    fontWeight: "700",
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  localRecipeList: {
    gap: 9,
    marginBottom: 24,
  },
  localRecipeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
    padding: 12,
  },
  localRecipeIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  localRecipeCopy: {
    flex: 1,
  },
  localRecipeName: {
    color: mealPrepTheme.text,
    fontSize: 14,
    fontWeight: "700",
  },
  localRecipeMeta: {
    color: mealPrepTheme.muted,
    fontSize: 11,
    marginTop: 4,
  },
  localRecipeDescription: {
    color: mealPrepTheme.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
  },
  showMoreButton: {
    alignItems: "center",
    paddingVertical: 9,
  },
  showMoreText: {
    color: mealPrepTheme.primary,
    fontSize: 13,
    fontWeight: "700",
  },
  cloudSection: {
    overflow: "hidden",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
    marginBottom: 20,
  },
  cloudSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 14,
  },
  cloudIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  cloudHeaderCopy: {
    flex: 1,
  },
  cloudTitle: {
    color: mealPrepTheme.text,
    fontSize: 14,
    fontWeight: "700",
  },
  cloudCaption: {
    color: mealPrepTheme.muted,
    fontSize: 11,
    marginTop: 3,
  },
  cloudManager: {
    borderTopWidth: 1,
    borderTopColor: mealPrepTheme.border,
    padding: 14,
  },
  cloudDescription: {
    color: mealPrepTheme.muted,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 13,
  },
  cloudRecipeCard: {
    borderRadius: 13,
    backgroundColor: mealPrepTheme.background,
    marginTop: 10,
    padding: 12,
  },
  cloudRecipeMain: {
    marginBottom: 8,
  },
  cloudRecipeName: {
    color: mealPrepTheme.text,
    fontSize: 14,
    fontWeight: "700",
  },
  cloudRecipeMeta: {
    color: mealPrepTheme.muted,
    fontSize: 11,
    marginTop: 4,
  },
  rowActions: {
    flexDirection: "row",
    gap: 14,
  },
  smallAction: {
    paddingVertical: 4,
  },
  detailLink: {
    color: mealPrepTheme.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  deleteLink: {
    color: mealPrepTheme.danger,
    fontSize: 12,
    fontWeight: "700",
  },
  paginationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
  },
  paginationButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  pageInfo: {
    color: mealPrepTheme.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  footerLinks: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 24,
    paddingVertical: 8,
  },
  footerLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  footerLinkText: {
    color: mealPrepTheme.muted,
    fontSize: 12,
    fontWeight: "600",
  },
});

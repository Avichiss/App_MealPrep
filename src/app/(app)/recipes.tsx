import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { getApiRecipes } from "@/data/mealApi";
import { getRecipes, type Recipe } from "@/data/recipes";
import { mealPrepTheme } from "@/constants/mealPrepTheme";

type RecipeFilter = "Semua" | "Resepku" | "Inspirasi";

export default function RecipesScreen() {
  const router = useRouter();
  const [localRecipes, setLocalRecipes] = useState<Recipe[]>(getRecipes());
  const [inspirationRecipes, setInspirationRecipes] = useState<Recipe[]>([]);
  const [filter, setFilter] = useState<RecipeFilter>("Semua");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useFocusEffect(
    useCallback(() => {
      setLocalRecipes(getRecipes());
    }, []),
  );

  useEffect(() => {
    let active = true;

    getApiRecipes("chicken")
      .then((recipes) => {
        if (active) setInspirationRecipes(recipes);
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Inspirasi resep belum dapat dimuat.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const visibleRecipes = useMemo(() => {
    const source =
      filter === "Resepku"
        ? localRecipes
        : filter === "Inspirasi"
          ? inspirationRecipes
          : [...localRecipes, ...inspirationRecipes];
    const normalizedSearch = search.trim().toLocaleLowerCase("id-ID");

    return normalizedSearch
      ? source.filter((recipe) =>
          `${recipe.name} ${recipe.category ?? ""}`
            .toLocaleLowerCase("id-ID")
            .includes(normalizedSearch),
        )
      : source;
  }, [filter, inspirationRecipes, localRecipes, search]);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>KOLEKSI MEALPREPHQ</Text>
          <Text style={styles.title}>Temukan menumu</Text>
          <Text style={styles.subtitle}>
            Resep tersimpan dan ide untuk meal prep berikutnya.
          </Text>
        </View>
        <View style={styles.headerIcon}>
          <Ionicons
            name="restaurant"
            size={22}
            color={mealPrepTheme.primary}
          />
        </View>
      </View>

      <Pressable
        style={styles.createCard}
        onPress={() => router.push("/(app)/camera")}
      >
        <View style={styles.createIcon}>
          <Ionicons name="camera" size={22} color={mealPrepTheme.primaryDark} />
        </View>
        <View style={styles.createCopy}>
          <Text style={styles.createTitle}>Punya menu baru?</Text>
          <Text style={styles.createSubtitle}>
            Foto makanan dan catat resepnya.
          </Text>
        </View>
        <Ionicons
          name="arrow-forward"
          size={19}
          color={mealPrepTheme.primaryDark}
        />
      </Pressable>

      <View style={styles.searchBox}>
        <Ionicons
          name="search-outline"
          size={19}
          color={mealPrepTheme.muted}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari nama atau kategori resep"
          placeholderTextColor={mealPrepTheme.muted}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hapus pencarian"
            onPress={() => setSearch("")}
          >
            <Ionicons
              name="close-circle"
              size={19}
              color={mealPrepTheme.muted}
            />
          </Pressable>
        )}
      </View>

      <View style={styles.filters}>
        {(["Semua", "Resepku", "Inspirasi"] as const).map((item) => {
          const selected = item === filter;

          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.filterChip, selected && styles.filterChipActive]}
              onPress={() => setFilter(item)}
            >
              <Text
                style={[
                  styles.filterText,
                  selected && styles.filterTextActive,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.listHeading}>
        <View>
          <Text style={styles.sectionTitle}>
            {filter === "Resepku"
              ? "Resep buatanmu"
              : filter === "Inspirasi"
                ? "Inspirasi resep"
                : "Semua resep"}
          </Text>
          <Text style={styles.sectionCaption}>
            {visibleRecipes.length} menu untuk dijelajahi
          </Text>
        </View>
        {loading && (
          <ActivityIndicator size="small" color={mealPrepTheme.primary} />
        )}
      </View>

      {!!loadError && filter !== "Resepku" && (
        <View style={styles.notice}>
          <Ionicons
            name="cloud-offline-outline"
            size={19}
            color={mealPrepTheme.primary}
          />
          <Text style={styles.noticeText}>
            Inspirasi online tidak tersedia. Resep lokal tetap bisa dibuka.
          </Text>
        </View>
      )}

      <View style={styles.recipeList}>
        {visibleRecipes.map((recipe) => (
          <Pressable
            key={recipe.id}
            style={styles.recipeCard}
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
                style={styles.recipeImage}
              />
            ) : (
              <View style={styles.recipeImagePlaceholder}>
                <Ionicons
                  name="restaurant-outline"
                  size={26}
                  color={mealPrepTheme.primary}
                />
              </View>
            )}
            <View style={styles.recipeCopy}>
              <Text style={styles.recipeName} numberOfLines={2}>
                {recipe.name}
              </Text>
              <Text style={styles.recipeCategory} numberOfLines={1}>
                {recipe.category || "Resep pilihan"}
              </Text>
              <View style={styles.recipeMeta}>
                <Ionicons
                  name="time-outline"
                  size={14}
                  color={mealPrepTheme.muted}
                />
                <Text style={styles.recipeTime}>{recipe.time} menit</Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={mealPrepTheme.muted}
            />
          </Pressable>
        ))}
        {!loading && visibleRecipes.length === 0 && (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="search-outline"
                size={26}
                color={mealPrepTheme.primary}
              />
            </View>
            <Text style={styles.emptyTitle}>Resep belum ditemukan</Text>
            <Text style={styles.emptyCopy}>
              Coba kata kunci lain atau tambahkan resep lewat kamera.
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 30,
    backgroundColor: mealPrepTheme.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  eyebrow: {
    color: mealPrepTheme.primary,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  title: {
    color: mealPrepTheme.text,
    fontSize: 27,
    fontWeight: "800",
    marginTop: 5,
  },
  subtitle: {
    maxWidth: 280,
    color: mealPrepTheme.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  headerIcon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  createCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 18,
    backgroundColor: mealPrepTheme.accent,
    marginBottom: 16,
    padding: 14,
  },
  createIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: mealPrepTheme.surface,
  },
  createCopy: {
    flex: 1,
  },
  createTitle: {
    color: mealPrepTheme.primaryDark,
    fontSize: 14,
    fontWeight: "800",
  },
  createSubtitle: {
    color: mealPrepTheme.primaryDark,
    fontSize: 11,
    marginTop: 3,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    minHeight: 48,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    borderRadius: 15,
    backgroundColor: mealPrepTheme.surface,
    paddingHorizontal: 13,
  },
  searchInput: {
    flex: 1,
    color: mealPrepTheme.text,
    fontSize: 13,
    paddingVertical: 10,
  },
  filters: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
    marginBottom: 21,
  },
  filterChip: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  filterChipActive: {
    borderColor: mealPrepTheme.primary,
    backgroundColor: mealPrepTheme.primary,
  },
  filterText: {
    color: mealPrepTheme.muted,
    fontSize: 11,
    fontWeight: "700",
  },
  filterTextActive: {
    color: mealPrepTheme.surface,
  },
  listHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: {
    color: mealPrepTheme.text,
    fontSize: 18,
    fontWeight: "800",
  },
  sectionCaption: {
    color: mealPrepTheme.muted,
    fontSize: 11,
    marginTop: 3,
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderRadius: 13,
    backgroundColor: mealPrepTheme.primaryLight,
    marginBottom: 12,
    padding: 12,
  },
  noticeText: {
    flex: 1,
    color: mealPrepTheme.primaryDark,
    fontSize: 11,
    lineHeight: 16,
  },
  recipeList: {
    gap: 10,
  },
  recipeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 94,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: mealPrepTheme.border,
    backgroundColor: mealPrepTheme.surface,
    padding: 10,
  },
  recipeImage: {
    width: 72,
    height: 72,
    borderRadius: 13,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  recipeImagePlaceholder: {
    width: 72,
    height: 72,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  recipeCopy: {
    flex: 1,
    gap: 3,
  },
  recipeName: {
    color: mealPrepTheme.text,
    fontSize: 13,
    fontWeight: "700",
  },
  recipeCategory: {
    color: mealPrepTheme.primary,
    fontSize: 10,
    fontWeight: "600",
  },
  recipeMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 3,
  },
  recipeTime: {
    color: mealPrepTheme.muted,
    fontSize: 10,
  },
  emptyState: {
    alignItems: "center",
    borderRadius: 18,
    backgroundColor: mealPrepTheme.surface,
    padding: 24,
  },
  emptyIcon: {
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    backgroundColor: mealPrepTheme.primaryLight,
    marginBottom: 10,
  },
  emptyTitle: {
    color: mealPrepTheme.text,
    fontSize: 15,
    fontWeight: "700",
  },
  emptyCopy: {
    color: mealPrepTheme.muted,
    fontSize: 12,
    lineHeight: 17,
    textAlign: "center",
    marginTop: 5,
  },
});

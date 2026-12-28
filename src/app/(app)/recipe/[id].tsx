import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getApiRecipeById } from "@/data/mealApi";
import {
  canDeleteRecipe,
  deleteRecipe,
  getRecipeById,
  loadRecipes,
  type Recipe,
} from "@/data/recipes";
import { mealPrepTheme } from "@/constants/mealPrepTheme";

export default function RecipeDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const recipeId = Array.isArray(id) ? id[0] : id;
  const [localRecipe, setLocalRecipe] = useState(() =>
    recipeId ? getRecipeById(recipeId) : undefined,
  );
  const [apiResult, setApiResult] = useState<{
    id: string;
    recipe?: Recipe;
    error?: string;
  }>();

  useEffect(() => {
    loadRecipes().then(() =>
      setLocalRecipe(recipeId ? getRecipeById(recipeId) : undefined),
    );
  }, [recipeId]);

  useEffect(() => {
    if (!recipeId?.startsWith("mealdb-")) {
      return;
    }

    let active = true;

    getApiRecipeById(recipeId)
      .then((result) => {
        if (active) setApiResult({ id: recipeId, recipe: result });
      })
      .catch((err: unknown) => {
        if (active) {
          setApiResult({
            id: recipeId,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [recipeId]);

  const currentApiResult = apiResult?.id === recipeId ? apiResult : undefined;
  const loading = Boolean(recipeId?.startsWith("mealdb-")) && !currentApiResult;
  const error = currentApiResult?.error ?? "";
  const recipe = localRecipe ?? currentApiResult?.recipe;

  if (!recipe) {
    return (
      <View style={styles.emptyState}>
        {loading ? (
          <ActivityIndicator size="large" color={mealPrepTheme.primary} />
        ) : (
          <>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="restaurant-outline"
                size={30}
                color={mealPrepTheme.primary}
              />
            </View>
            <Text style={styles.emptyTitle}>
              {error || "Resep tidak ditemukan"}
            </Text>
          </>
        )}
        <Pressable
          style={styles.homeButton}
          onPress={() => router.replace("/(app)")}
        >
          <Text style={styles.homeButtonText}>Kembali ke beranda</Text>
        </Pressable>
      </View>
    );
  }

  const handleDelete = () => {
    Alert.alert("Hapus resep?", `"${recipe.name}" akan dihapus dari HP ini.`, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => {
          deleteRecipe(recipe.id);
          router.replace("/(app)");
        },
      },
    ]);
  };

  const instructionSteps =
    recipe.steps?.length
      ? recipe.steps
      : (recipe.instructions ?? "")
          .split(/\r?\n+/)
          .map((step) => step.trim())
          .filter(Boolean);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        {recipe.image ? (
          <Image
            source={{ uri: recipe.image }}
            style={styles.heroImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.heroArtwork}>
            <View style={styles.artworkCircle}>
              <Ionicons
                name="restaurant-outline"
                size={48}
                color={mealPrepTheme.primary}
              />
            </View>
            <Ionicons
              name="leaf"
              size={24}
              color={mealPrepTheme.primary}
              style={styles.artworkLeaf}
            />
          </View>
        )}
        <View style={styles.heroCopy}>
          <View style={styles.categoryBadge}>
            <Ionicons name="leaf-outline" size={14} color={mealPrepTheme.primary} />
            <Text style={styles.categoryText}>
              {recipe.category || "Resep mealprepHQ"}
            </Text>
          </View>
          <Text style={styles.title}>{recipe.name}</Text>
          <Text style={styles.description}>
            {recipe.description ||
              `Menu praktis yang bisa kamu siapkan di rumah dalam ${recipe.time} menit.`}
          </Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <Ionicons
              name="time-outline"
              size={19}
              color={mealPrepTheme.primary}
            />
          </View>
          <View>
            <Text style={styles.statLabel}>Waktu memasak</Text>
            <Text style={styles.statValue}>{recipe.time} menit</Text>
          </View>
        </View>
        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <Ionicons
              name="people-outline"
              size={19}
              color={mealPrepTheme.primary}
            />
          </View>
          <View>
            <Text style={styles.statLabel}>Porsi</Text>
            <Text style={styles.statValue}>
              {recipe.servings ? `${recipe.servings} orang` : "2 orang"}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Bahan-bahan</Text>
        <Text style={styles.sectionCaption}>
          {recipe.ingredients?.length ?? 0} bahan
        </Text>
      </View>
      {recipe.ingredients?.length ? (
        <View style={styles.ingredientsCard}>
          {recipe.ingredients.map((ingredient, index) => (
            <View
              key={`${index}-${ingredient}`}
              style={[
                styles.ingredientRow,
                index < recipe.ingredients!.length - 1 &&
                  styles.ingredientDivider,
              ]}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={19}
                color={mealPrepTheme.primary}
              />
              <Text style={styles.ingredientText}>{ingredient}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.emptyCopy}>Daftar bahan belum tersedia.</Text>
      )}

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Cara membuat</Text>
        <Text style={styles.sectionCaption}>
          {instructionSteps.length} langkah
        </Text>
      </View>
      {instructionSteps.length > 0 ? (
        <View style={styles.stepsList}>
          {instructionSteps.map((step, index) => (
            <View key={`${index}-${step}`} style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{index + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.emptyCopy}>Langkah memasak belum tersedia.</Text>
      )}

      {recipe.prepTip && (
        <View style={styles.tipCard}>
          <View style={styles.tipIcon}>
            <Ionicons
              name="bulb-outline"
              size={20}
              color={mealPrepTheme.primary}
            />
          </View>
          <View style={styles.tipCopy}>
            <Text style={styles.tipTitle}>Tips meal prep</Text>
            <Text style={styles.tipText}>{recipe.prepTip}</Text>
          </View>
        </View>
      )}

      <Pressable
        style={styles.homeButton}
        onPress={() => router.replace("/(app)")}
      >
        <Ionicons name="home-outline" size={18} color={mealPrepTheme.surface} />
        <Text style={styles.homeButtonText}>Kembali ke beranda</Text>
      </Pressable>

      {canDeleteRecipe(recipe.id) && (
        <Pressable style={styles.deleteButton} onPress={handleDelete}>
          <Ionicons
            name="trash-outline"
            size={18}
            color={mealPrepTheme.danger}
          />
          <Text style={styles.deleteButtonText}>Hapus resep</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: mealPrepTheme.background,
  },
  content: {
    padding: 18,
    paddingBottom: 36,
  },
  hero: {
    overflow: "hidden",
    borderRadius: 22,
    backgroundColor: mealPrepTheme.surface,
    marginBottom: 14,
  },
  heroImage: {
    width: "100%",
    height: 210,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  heroArtwork: {
    height: 168,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: mealPrepTheme.primaryLight,
  },
  artworkCircle: {
    width: 94,
    height: 94,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 47,
    backgroundColor: mealPrepTheme.surface,
  },
  artworkLeaf: {
    position: "absolute",
    right: "34%",
    bottom: 38,
  },
  heroCopy: {
    padding: 17,
  },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    borderRadius: 20,
    backgroundColor: mealPrepTheme.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  categoryText: {
    color: mealPrepTheme.primaryDark,
    fontSize: 11,
    fontWeight: "700",
  },
  title: {
    color: mealPrepTheme.text,
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 30,
    marginTop: 12,
  },
  description: {
    color: mealPrepTheme.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 22,
  },
  statCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderRadius: 15,
    backgroundColor: mealPrepTheme.surface,
    padding: 12,
  },
  statIcon: {
    width: 37,
    height: 37,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: mealPrepTheme.primaryLight,
  },
  statLabel: {
    color: mealPrepTheme.muted,
    fontSize: 10,
  },
  statValue: {
    color: mealPrepTheme.text,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: {
    color: mealPrepTheme.text,
    fontSize: 17,
    fontWeight: "800",
  },
  sectionCaption: {
    color: mealPrepTheme.muted,
    fontSize: 11,
  },
  ingredientsCard: {
    borderRadius: 16,
    backgroundColor: mealPrepTheme.surface,
    marginBottom: 22,
    paddingHorizontal: 14,
  },
  ingredientRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
  },
  ingredientDivider: {
    borderBottomWidth: 1,
    borderBottomColor: mealPrepTheme.border,
  },
  ingredientText: {
    flex: 1,
    color: mealPrepTheme.text,
    fontSize: 13,
    lineHeight: 19,
  },
  stepsList: {
    gap: 13,
    marginBottom: 22,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
  },
  stepNumber: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: mealPrepTheme.primary,
  },
  stepNumberText: {
    color: mealPrepTheme.surface,
    fontSize: 12,
    fontWeight: "700",
  },
  stepText: {
    flex: 1,
    color: mealPrepTheme.text,
    fontSize: 13,
    lineHeight: 20,
    paddingTop: 3,
  },
  emptyCopy: {
    color: mealPrepTheme.muted,
    fontSize: 13,
    marginBottom: 18,
  },
  tipCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: 16,
    backgroundColor: mealPrepTheme.primaryLight,
    marginBottom: 20,
    padding: 14,
  },
  tipIcon: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: mealPrepTheme.surface,
  },
  tipCopy: {
    flex: 1,
  },
  tipTitle: {
    color: mealPrepTheme.primaryDark,
    fontSize: 13,
    fontWeight: "800",
  },
  tipText: {
    color: mealPrepTheme.text,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: mealPrepTheme.background,
    padding: 24,
  },
  emptyIcon: {
    width: 62,
    height: 62,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: mealPrepTheme.primaryLight,
    marginBottom: 14,
  },
  emptyTitle: {
    color: mealPrepTheme.text,
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 20,
  },
  homeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    backgroundColor: mealPrepTheme.primary,
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: mealPrepTheme.danger,
    marginTop: 10,
    paddingVertical: 12,
  },
  deleteButtonText: {
    color: mealPrepTheme.danger,
    fontSize: 13,
    fontWeight: "700",
  },
  homeButtonText: {
    color: mealPrepTheme.surface,
    fontSize: 13,
    fontWeight: "700",
  },
});

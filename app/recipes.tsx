import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ChefHat,
  Clock,
  Flame,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Palette } from '@/constants/Theme';
import { uploadExerciseMedia } from '@/lib/gym';
import {
  createCommunityRecipe,
  deleteCommunityRecipe,
  fetchRecipes,
  fetchUserRecipeRatings,
  rateRecipe,
} from '@/lib/recipes';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme } from '@/providers/ThemeProvider';
import {
  RECIPE_GOAL_LABELS,
  RECIPE_MEAL_LABELS,
  type Recipe,
  type RecipeGoal,
  type RecipeMealType,
} from '@/types/database';

type GoalFilter = 'all' | RecipeGoal | 'community';
type MealFilter = 'all' | RecipeMealType;

const MEAL_TYPES: RecipeMealType[] = ['breakfast', 'lunch', 'dinner', 'snack', 'shake'];
const GOAL_TYPES: RecipeGoal[] = ['gain', 'lose', 'maintain'];

export default function RecipesScreen() {
  const { theme, accent } = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, profile } = useAuth();

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [userRatings, setUserRatings] = useState<Map<string, number>>(new Map());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState('');
  const [goalFilter, setGoalFilter] = useState<GoalFilter>('all');
  const [mealFilter, setMealFilter] = useState<MealFilter>('all');

  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [ratingBusy, setRatingBusy] = useState(false);

  // Share recipe modal
  const [shareVisible, setShareVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newGoal, setNewGoal] = useState<RecipeGoal>('gain');
  const [newMealType, setNewMealType] = useState<RecipeMealType>('lunch');
  const [newPrep, setNewPrep] = useState('15');
  const [newCalories, setNewCalories] = useState('520');
  const [newProtein, setNewProtein] = useState('38');
  const [newCarbs, setNewCarbs] = useState('50');
  const [newFat, setNewFat] = useState('15');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newIngredientsText, setNewIngredientsText] = useState('');
  const [newStepsText, setNewStepsText] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingRecipe, setSavingRecipe] = useState(false);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      try {
        const [list, ratings] = await Promise.all([
          fetchRecipes(),
          user ? fetchUserRecipeRatings(user.id) : Promise.resolve(new Map<string, number>()),
        ]);
        setRecipes(list);
        setUserRatings(ratings);
      } catch (err) {
        console.warn('[GymHabs] Error cargando recetas:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipes.filter((r) => {
      if (goalFilter === 'community' && !r.is_community) return false;
      if (goalFilter !== 'all' && goalFilter !== 'community' && r.goal !== goalFilter) {
        return false;
      }
      if (mealFilter !== 'all' && r.meal_type !== mealFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.author_name.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.toLowerCase().includes(q))
      );
    });
  }, [recipes, goalFilter, mealFilter, search]);

  const handleRate = async (recipe: Recipe, stars: number) => {
    if (!user) return;
    setRatingBusy(true);
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    try {
      const stats = await rateRecipe(user.id, recipe.id, stars);
      setUserRatings((prev) => {
        const next = new Map(prev);
        next.set(recipe.id, stars);
        return next;
      });
      const updated: Recipe = {
        ...recipe,
        avg_rating: stats.avg_rating,
        rating_count: stats.rating_count,
      };
      setRecipes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setSelectedRecipe(updated);
    } catch (err) {
      Alert.alert(
        'Error',
        err instanceof Error ? err.message : 'No se pudo guardar tu puntuación.'
      );
    } finally {
      setRatingBusy(false);
    }
  };

  const handlePickPhoto = async () => {
    if (!user) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permiso requerido', 'Activa acceso a tu galería para subir una foto.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    setUploadingPhoto(true);
    try {
      const uploaded = await uploadExerciseMedia(
        user.id,
        asset.uri,
        asset.mimeType ?? 'image/jpeg'
      );
      const { data: signedData } = await supabase.storage
        .from('exercise-media')
        .createSignedUrl(uploaded.storagePath, 60 * 60 * 24 * 365);
      if (signedData?.signedUrl) {
        setNewImageUrl(signedData.signedUrl);
      }
    } catch (err) {
      Alert.alert(
        'Error subiendo foto',
        err instanceof Error ? err.message : 'No se pudo subir la imagen.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePublishRecipe = async () => {
    if (!user) return;
    if (!newTitle.trim()) {
      Alert.alert('Falta título', 'Escribe un nombre para tu receta.');
      return;
    }
    const ingredients = newIngredientsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const steps = newStepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (ingredients.length === 0 || steps.length === 0) {
      Alert.alert(
        'Faltan detalles',
        'Agrega al menos un ingrediente y un paso de preparación (uno por línea).'
      );
      return;
    }

    setSavingRecipe(true);
    try {
      const created = await createCommunityRecipe(user.id, {
        title: newTitle,
        author_name:
          profile?.display_name || user.email?.split('@')[0] || 'Atleta GymHabs',
        goal: newGoal,
        meal_type: newMealType,
        image_url: newImageUrl || null,
        prep_minutes: Math.max(1, parseInt(newPrep || '15', 10) || 15),
        calories: Math.max(0, parseInt(newCalories || '400', 10) || 400),
        protein_g: Math.max(0, parseInt(newProtein || '30', 10) || 30),
        carbs_g: Math.max(0, parseInt(newCarbs || '40', 10) || 40),
        fat_g: Math.max(0, parseInt(newFat || '12', 10) || 12),
        ingredients,
        steps,
      });
      setRecipes((prev) => [created, ...prev]);
      setShareVisible(false);
      setNewTitle('');
      setNewImageUrl('');
      setNewIngredientsText('');
      setNewStepsText('');
      Alert.alert(
        '¡Receta compartida!',
        'Todos los usuarios de GymHabs ya pueden verla, prepararla y puntuarla.'
      );
    } catch (err) {
      Alert.alert(
        'Error al compartir',
        err instanceof Error ? err.message : 'No se pudo publicar la receta.'
      );
    } finally {
      setSavingRecipe(false);
    }
  };

  const handleDeleteOwnRecipe = (recipe: Recipe) => {
    Alert.alert(
      'Eliminar receta',
      `¿Quieres eliminar "${recipe.title}" de la comunidad?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await deleteCommunityRecipe(recipe.id);
            setRecipes((prev) => prev.filter((r) => r.id !== recipe.id));
            setSelectedRecipe(null);
          },
        },
      ]
    );
  };

  const renderStars = (avg: number, count: number) => (
    <View style={styles.starRow}>
      <Star
        size={13}
        color="#F59E0B"
        fill={count > 0 ? '#F59E0B' : 'transparent'}
      />
      <Text style={[styles.starText, { color: theme.text }]}>
        {count > 0 ? Number(avg).toFixed(1) : 'Nueva'}
      </Text>
      {count > 0 && (
        <Text style={[styles.starCount, { color: theme.textMuted }]}>({count})</Text>
      )}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View
        style={[
          styles.topBar,
          {
            borderBottomColor: theme.cardBorder,
            paddingTop: Math.max(insets.top + 8, 18),
          },
        ]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={theme.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Cocina Saludable
          </Text>
          <Text style={[styles.headerSub, { color: theme.textMuted }]}>
            {recipes.length} recetas · Subir o bajar peso
          </Text>
        </View>
        <Pressable
          onPress={() => setShareVisible(true)}
          style={[styles.shareBtn, { backgroundColor: Palette.habit }]}>
          <Plus size={15} color="#FFFFFF" strokeWidth={2.8} />
          <Text style={styles.shareBtnText}>Compartir</Text>
        </Pressable>
      </View>

      <View style={styles.controlsWrap}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}>
          <Search size={16} color={theme.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar receta o ingrediente..."
            placeholderTextColor={theme.textMuted}
            style={[styles.searchInput, { color: theme.text }]}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <X size={16} color={theme.textMuted} />
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}>
          {(
            [
              { id: 'all', label: 'Todas', color: accent },
              { id: 'gain', label: 'Subir peso', color: RECIPE_GOAL_LABELS.gain.color },
              { id: 'lose', label: 'Bajar peso', color: RECIPE_GOAL_LABELS.lose.color },
              {
                id: 'maintain',
                label: 'Mantener',
                color: RECIPE_GOAL_LABELS.maintain.color,
              },
              { id: 'community', label: 'Comunidad', color: '#8B5CF6' },
            ] as const
          ).map((g) => {
            const active = goalFilter === g.id;
            return (
              <Pressable
                key={g.id}
                onPress={() => setGoalFilter(g.id)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? g.color : theme.card,
                    borderColor: active ? g.color : theme.cardBorder,
                  },
                ]}>
                <Text
                  style={[
                    styles.filterChipText,
                    { color: active ? '#FFFFFF' : theme.text },
                  ]}>
                  {g.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}>
          {(
            [
              { id: 'all', label: 'Cualquier hora' },
              ...MEAL_TYPES.map((m) => ({ id: m, label: RECIPE_MEAL_LABELS[m] })),
            ] as { id: MealFilter; label: string }[]
          ).map((m) => {
            const active = mealFilter === m.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => setMealFilter(m.id)}
                style={[
                  styles.subChip,
                  {
                    backgroundColor: active ? accent + '22' : 'transparent',
                    borderColor: active ? accent : theme.cardBorder,
                  },
                ]}>
                <Text
                  style={[
                    styles.subChipText,
                    { color: active ? accent : theme.textMuted },
                  ]}>
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Palette.habit} />
        </View>
      ) : (
        <FlatList
          data={filteredRecipes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          initialNumToRender={10}
          maxToRenderPerBatch={12}
          windowSize={7}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              tintColor={Palette.habit}
            />
          }
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <ChefHat size={32} color={Palette.habit} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                No hay recetas con ese filtro
              </Text>
              <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                Prueba otra búsqueda o comparte tu propia receta con la comunidad.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const goalInfo = RECIPE_GOAL_LABELS[item.goal];
            return (
              <Pressable
                onPress={() => setSelectedRecipe(item)}
                style={[
                  styles.recipeCard,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                ]}>
                {item.image_url ? (
                  <Image
                    source={{ uri: item.image_url }}
                    style={styles.recipeThumb}
                    contentFit="cover"
                    transition={150}
                  />
                ) : (
                  <View
                    style={[
                      styles.recipeThumb,
                      styles.thumbPlaceholder,
                      { backgroundColor: goalInfo.color + '20' },
                    ]}>
                    <ChefHat size={26} color={goalInfo.color} />
                  </View>
                )}

                <View style={styles.recipeInfo}>
                  <View style={styles.badgeRow}>
                    <View
                      style={[
                        styles.goalBadge,
                        { backgroundColor: goalInfo.color + '20' },
                      ]}>
                      <Text style={[styles.goalBadgeText, { color: goalInfo.color }]}>
                        {goalInfo.short}
                      </Text>
                    </View>
                    <Text style={[styles.mealLabel, { color: theme.textMuted }]}>
                      {RECIPE_MEAL_LABELS[item.meal_type]}
                    </Text>
                    {item.is_community && (
                      <View style={[styles.goalBadge, { backgroundColor: '#8B5CF620' }]}>
                        <Users size={10} color="#8B5CF6" />
                      </View>
                    )}
                  </View>

                  <Text
                    style={[styles.recipeTitle, { color: theme.text }]}
                    numberOfLines={2}>
                    {item.title}
                  </Text>

                  <View style={styles.macroLine}>
                    <Flame size={11} color="#F59E0B" />
                    <Text style={[styles.macroText, { color: theme.textMuted }]}>
                      {item.calories} kcal · P {item.protein_g}g · C {item.carbs_g}g
                    </Text>
                  </View>

                  <View style={styles.cardBottomRow}>
                    {renderStars(item.avg_rating, item.rating_count)}
                    <View style={styles.timeRow}>
                      <Clock size={11} color={theme.textMuted} />
                      <Text style={[styles.timeText, { color: theme.textMuted }]}>
                        {item.prep_minutes} min
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            );
          }}
        />
      )}

      {/* Modal Detalle de Receta */}
      <Modal
        visible={Boolean(selectedRecipe)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedRecipe(null)}>
        {selectedRecipe && (
          <View style={[styles.modalContainer, { backgroundColor: theme.bg }]}>
            <View style={[styles.modalHeader, { borderBottomColor: theme.cardBorder }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]} numberOfLines={1}>
                Receta saludable
              </Text>
              <Pressable onPress={() => setSelectedRecipe(null)} style={{ padding: 4 }}>
                <X size={22} color={theme.textMuted} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.detailBody}>
              {selectedRecipe.image_url ? (
                <Image
                  source={{ uri: selectedRecipe.image_url }}
                  style={styles.heroImage}
                  contentFit="cover"
                />
              ) : null}

              <View style={styles.badgeRow}>
                <View
                  style={[
                    styles.goalBadge,
                    {
                      backgroundColor:
                        RECIPE_GOAL_LABELS[selectedRecipe.goal].color + '20',
                    },
                  ]}>
                  <Text
                    style={[
                      styles.goalBadgeText,
                      { color: RECIPE_GOAL_LABELS[selectedRecipe.goal].color },
                    ]}>
                    {RECIPE_GOAL_LABELS[selectedRecipe.goal].label}
                  </Text>
                </View>
                <View style={[styles.goalBadge, { backgroundColor: theme.card }]}>
                  <Text style={[styles.goalBadgeText, { color: theme.textMuted }]}>
                    {RECIPE_MEAL_LABELS[selectedRecipe.meal_type]} ·{' '}
                    {selectedRecipe.prep_minutes} min
                  </Text>
                </View>
              </View>

              <Text style={[styles.detailTitle, { color: theme.text }]}>
                {selectedRecipe.title}
              </Text>
              <Text style={[styles.authorLine, { color: theme.textMuted }]}>
                Por {selectedRecipe.author_name}
              </Text>

              <View style={styles.macroGrid}>
                {[
                  { label: 'Calorías', val: `${selectedRecipe.calories}`, unit: 'kcal', color: '#F59E0B' },
                  { label: 'Proteína', val: `${selectedRecipe.protein_g}g`, unit: 'músculo', color: '#22C55E' },
                  { label: 'Carbos', val: `${selectedRecipe.carbs_g}g`, unit: 'energía', color: '#3B82F6' },
                  { label: 'Grasas', val: `${selectedRecipe.fat_g}g`, unit: 'saludables', color: '#8B5CF6' },
                ].map((m) => (
                  <View
                    key={m.label}
                    style={[
                      styles.macroCard,
                      { backgroundColor: theme.card, borderColor: theme.cardBorder },
                    ]}>
                    <Text style={[styles.macroCardVal, { color: m.color }]}>{m.val}</Text>
                    <Text style={[styles.macroCardLbl, { color: theme.textMuted }]}>
                      {m.label}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Puntuar del 1 al 5 */}
              <View
                style={[
                  styles.ratingBox,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                ]}>
                <View style={styles.ratingTopRow}>
                  <Text style={[styles.sectionHeading, { color: theme.text }]}>
                    Puntúa esta receta (1 a 5)
                  </Text>
                  {renderStars(selectedRecipe.avg_rating, selectedRecipe.rating_count)}
                </View>
                <View style={styles.starsPickerRow}>
                  {[1, 2, 3, 4, 5].map((starNum) => {
                    const myRating = userRatings.get(selectedRecipe.id) ?? 0;
                    const filled = starNum <= myRating;
                    return (
                      <Pressable
                        key={starNum}
                        disabled={ratingBusy}
                        onPress={() => handleRate(selectedRecipe, starNum)}
                        style={[
                          styles.starBtn,
                          {
                            backgroundColor: filled ? '#F59E0B22' : theme.inputBg,
                            borderColor: filled ? '#F59E0B' : theme.cardBorder,
                          },
                        ]}>
                        <Star
                          size={22}
                          color="#F59E0B"
                          fill={filled ? '#F59E0B' : 'transparent'}
                        />
                        <Text style={[styles.starBtnNum, { color: theme.text }]}>
                          {starNum}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ gap: 8 }}>
                <Text style={[styles.sectionHeading, { color: theme.text }]}>
                  Ingredientes
                </Text>
                <View
                  style={[
                    styles.listCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  {selectedRecipe.ingredients.map((ing, i) => (
                    <View key={i} style={styles.bulletRow}>
                      <View
                        style={[styles.bulletDot, { backgroundColor: Palette.habit }]}
                      />
                      <Text style={[styles.bulletText, { color: theme.text }]}>
                        {ing}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <View style={{ gap: 8 }}>
                <Text style={[styles.sectionHeading, { color: theme.text }]}>
                  Pasos a seguir
                </Text>
                <View
                  style={[
                    styles.listCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  {selectedRecipe.steps.map((step, i) => (
                    <View key={i} style={styles.stepRow}>
                      <View
                        style={[styles.stepNum, { backgroundColor: accent + '22' }]}>
                        <Text style={[styles.stepNumText, { color: accent }]}>
                          {i + 1}
                        </Text>
                      </View>
                      <Text style={[styles.stepText, { color: theme.text }]}>{step}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {user && selectedRecipe.user_id === user.id && (
                <Pressable
                  onPress={() => handleDeleteOwnRecipe(selectedRecipe)}
                  style={[styles.deleteBtn, { borderColor: Palette.danger + '55' }]}>
                  <Trash2 size={15} color={Palette.danger} />
                  <Text style={[styles.deleteBtnText, { color: Palette.danger }]}>
                    Eliminar mi receta
                  </Text>
                </Pressable>
              )}
            </ScrollView>
          </View>
        )}
      </Modal>

      {/* Modal Compartir Receta */}
      <Modal
        visible={shareVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShareVisible(false)}>
        <KeyboardAvoidingView
          style={[styles.modalContainer, { backgroundColor: theme.bg }]}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalHeader, { borderBottomColor: theme.cardBorder }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              Compartir receta con la comunidad
            </Text>
            <Pressable onPress={() => setShareVisible(false)} style={{ padding: 4 }}>
              <X size={22} color={theme.textMuted} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.formBody}
            keyboardShouldPersistTaps="handled">
            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                Nombre de la receta
              </Text>
              <TextInput
                value={newTitle}
                onChangeText={setNewTitle}
                placeholder="Ej. Bowl de pollo y batata para volumen"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.card,
                    color: theme.text,
                    borderColor: theme.cardBorder,
                  },
                ]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                Objetivo fitness
              </Text>
              <View style={styles.row}>
                {GOAL_TYPES.map((g) => {
                  const info = RECIPE_GOAL_LABELS[g];
                  const active = newGoal === g;
                  return (
                    <Pressable
                      key={g}
                      onPress={() => setNewGoal(g)}
                      style={[
                        styles.goalSelectBtn,
                        {
                          backgroundColor: active ? info.color : theme.card,
                          borderColor: active ? info.color : theme.cardBorder,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.filterChipText,
                          { color: active ? '#FFFFFF' : theme.text },
                        ]}>
                        {info.short}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                Momento del día
              </Text>
              <View style={styles.wrapRow}>
                {MEAL_TYPES.map((m) => {
                  const active = newMealType === m;
                  return (
                    <Pressable
                      key={m}
                      onPress={() => setNewMealType(m)}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: active ? accent : theme.card,
                          borderColor: active ? accent : theme.cardBorder,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.filterChipText,
                          { color: active ? '#FFFFFF' : theme.text },
                        ]}>
                        {RECIPE_MEAL_LABELS[m]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Minutos</Text>
                <TextInput
                  value={newPrep}
                  onChangeText={setNewPrep}
                  keyboardType="number-pad"
                  style={[
                    styles.input,
                    { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                  ]}
                />
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Kcal</Text>
                <TextInput
                  value={newCalories}
                  onChangeText={setNewCalories}
                  keyboardType="number-pad"
                  style={[
                    styles.input,
                    { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                  ]}
                />
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Prot (g)</Text>
                <TextInput
                  value={newProtein}
                  onChangeText={setNewProtein}
                  keyboardType="number-pad"
                  style={[
                    styles.input,
                    { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                  ]}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Carbos (g)</Text>
                <TextInput
                  value={newCarbs}
                  onChangeText={setNewCarbs}
                  keyboardType="number-pad"
                  style={[
                    styles.input,
                    { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                  ]}
                />
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Grasas (g)</Text>
                <TextInput
                  value={newFat}
                  onChangeText={setNewFat}
                  keyboardType="number-pad"
                  style={[
                    styles.input,
                    { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                  ]}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                Foto del plato (opcional)
              </Text>
              <Pressable
                onPress={handlePickPhoto}
                disabled={uploadingPhoto}
                style={[
                  styles.uploadBtn,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                ]}>
                {uploadingPhoto ? (
                  <ActivityIndicator size="small" color={accent} />
                ) : (
                  <>
                    <Upload size={16} color={accent} />
                    <Text style={[styles.uploadBtnText, { color: theme.text }]}>
                      {newImageUrl ? 'Foto cargada (toca para cambiar)' : 'Subir foto desde galería'}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                Ingredientes (uno por línea)
              </Text>
              <TextInput
                value={newIngredientsText}
                onChangeText={setNewIngredientsText}
                multiline
                numberOfLines={4}
                placeholder={'200g de pechuga de pollo\n180g de arroz cocido\n1/2 aguacate'}
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.textArea,
                  { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                ]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                Pasos de preparación (uno por línea)
              </Text>
              <TextInput
                value={newStepsText}
                onChangeText={setNewStepsText}
                multiline
                numberOfLines={4}
                placeholder={'Sazona el pollo y cocínalo a la plancha\nSirve junto al arroz y aguacate'}
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.textArea,
                  { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                ]}
              />
            </View>

            <Pressable
              onPress={handlePublishRecipe}
              disabled={savingRecipe}
              style={[
                styles.publishBtn,
                { backgroundColor: Palette.habit, opacity: savingRecipe ? 0.7 : 1 },
              ]}>
              {savingRecipe ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.publishBtnText}>Publicar receta</Text>
              )}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 19, fontWeight: '800' },
  headerSub: { fontSize: 12, marginTop: 1 },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
  },
  shareBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  controlsWrap: { paddingHorizontal: 16, paddingTop: 12, gap: 8 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: { flex: 1, fontSize: 14 },
  chipRow: { gap: 6, paddingBottom: 2 },
  filterChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterChipText: { fontSize: 12, fontWeight: '700' },
  subChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  subChipText: { fontSize: 11, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: 16, gap: 10, paddingBottom: 36 },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800' },
  emptySub: { fontSize: 13, textAlign: 'center' },
  recipeCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
    padding: 10,
    gap: 12,
  },
  recipeThumb: {
    width: 92,
    height: 92,
    borderRadius: 12,
  },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  recipeInfo: { flex: 1, justifyContent: 'space-between', gap: 4 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  goalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  goalBadgeText: { fontSize: 10, fontWeight: '800' },
  mealLabel: { fontSize: 11, fontWeight: '600' },
  recipeTitle: { fontSize: 14, fontWeight: '800', lineHeight: 19 },
  macroLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  macroText: { fontSize: 11, fontWeight: '600' },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  starRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  starText: { fontSize: 12, fontWeight: '800' },
  starCount: { fontSize: 11 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  timeText: { fontSize: 11, fontWeight: '600' },
  modalContainer: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', flex: 1 },
  detailBody: { padding: 18, gap: 14, paddingBottom: 44 },
  heroImage: { width: '100%', height: 210, borderRadius: 16 },
  detailTitle: { fontSize: 21, fontWeight: '800', lineHeight: 26 },
  authorLine: { fontSize: 12, fontWeight: '600', marginTop: -8 },
  macroGrid: { flexDirection: 'row', gap: 8 },
  macroCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  macroCardVal: { fontSize: 15, fontWeight: '800' },
  macroCardLbl: { fontSize: 10, fontWeight: '600' },
  ratingBox: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  ratingTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  starsPickerRow: { flexDirection: 'row', gap: 8 },
  starBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 2,
  },
  starBtnNum: { fontSize: 11, fontWeight: '800' },
  sectionHeading: { fontSize: 15, fontWeight: '800' },
  listCard: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  bulletDot: { width: 7, height: 7, borderRadius: 99, marginTop: 6 },
  bulletText: { flex: 1, fontSize: 14, lineHeight: 20 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: { fontSize: 12, fontWeight: '800' },
  stepText: { flex: 1, fontSize: 14, lineHeight: 20 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
  },
  deleteBtnText: { fontSize: 13, fontWeight: '700' },
  formBody: { padding: 18, gap: 14, paddingBottom: 140 },
  field: { gap: 6 },
  fieldLabel: { fontSize: 12, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    minHeight: 88,
    textAlignVertical: 'top',
  },
  row: { flexDirection: 'row', gap: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  goalSelectBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 13,
  },
  uploadBtnText: { fontSize: 13, fontWeight: '700' },
  publishBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  publishBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});

import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSuggestBlends } from "@workspace/api-client-react";
import type { BlendRecipe } from "@workspace/api-client-react";

import { BlendCard } from "@/components/BlendCard";
import { IngredientTag } from "@/components/IngredientTag";
import { useBlendHistory } from "@/context/BlendHistoryContext";
import { DIETARY_OPTIONS, usePreferences } from "@/context/PreferencesContext";
import { useColors } from "@/hooks/useColors";

const GOAL_OPTIONS = ["Energy Boost", "Weight Loss", "Weight Gain", "Immunity", "Muscle Recovery", "Detox", "Relaxation"];

export default function BlendScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [inputText, setInputText] = useState("");
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [selectedGoal, setSelectedGoal] = useState<string | null>(null);
  const [showDietary, setShowDietary] = useState(false);
  const [triggerSuggest, setTriggerSuggest] = useState(false);
  const [blendImages, setBlendImages] = useState<Record<string, string>>({});
  const justHandledKeyRef = useRef(false);
  const pollTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const { dietaryFilters, toggleFilter, hasFilter } = usePreferences();
  const { addSession } = useBlendHistory();

  const { data, isPending: isFetching, isError, mutate } = useSuggestBlends();

  useEffect(() => {
    return () => { pollTimers.current.forEach(clearTimeout); };
  }, []);

  useEffect(() => {
    if (!data?.blends?.length) return;
    pollTimers.current.forEach(clearTimeout);
    pollTimers.current = [];
    setBlendImages({});
    addSession(data.blends, ingredients);
    const apiBase = process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000";
    
    data.blends.forEach((blend) => {
      let attempts = 0;
      const MAX_ATTEMPTS = 24;
      const poll = async () => {
        if (attempts >= MAX_ATTEMPTS) return;
        attempts++;
        try {
          const response = await fetch(`${apiBase}/api/blends/generated-image/${blend.id}`);
          const result = await response.json() as { ready: boolean; url?: string; failed?: boolean };
          if (result.ready && result.url) {
            setBlendImages((prev) => ({ ...prev, [blend.id]: result.url! }));
          } else if (result.failed) {
            // Signal failure by setting a placeholder or special value
            setBlendImages((prev) => ({ ...prev, [blend.id]: "FAILED" }));
          } else {
            const timer = setTimeout(poll, 2500);
            pollTimers.current.push(timer);
          }
        } catch {
          const timer = setTimeout(poll, 3000);
          pollTimers.current.push(timer);
        }
      };
      poll();
    });
  }, [data]);

  const addIngredient = (text: string) => {
    const trimmed = text.trim();
    if (trimmed && !ingredients.includes(trimmed)) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setIngredients((prev) => [...prev, trimmed]);
    }
    setInputText("");
  };

  const removeIngredient = (item: string) => {
    setIngredients((prev) => prev.filter((i) => i !== item));
  };

  const handleBlend = () => {
    if (ingredients.length === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTriggerSuggest(true);
    mutate({
      data: {
        ingredients,
        goal: selectedGoal ?? undefined,
        dietaryFilters: dietaryFilters.length > 0 ? dietaryFilters : undefined,
      },
    });
  };

  const handleKeyPress = (e: { nativeEvent: { key: string } }) => {
    if (e.nativeEvent.key === "Enter" || e.nativeEvent.key === ",") {
      justHandledKeyRef.current = true;
      addIngredient(inputText);
    }
  };

  const handleSubmitEditing = () => {
    if (justHandledKeyRef.current) {
      justHandledKeyRef.current = false;
      return;
    }
    addIngredient(inputText);
  };

  const blendsWithImages: BlendRecipe[] = (data?.blends ?? []).map((blend) => {
    let imageUrl = blend.imageUrl;
    const generatedUrl = blendImages[blend.id];
    
    if (generatedUrl === "FAILED") {
      // High quality placeholders based on category
      const category = (blend.category || "Smoothie").toLowerCase();
      if (category.includes("juice")) imageUrl = "https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?q=80&w=800&auto=format&fit=crop";
      else if (category.includes("soup")) imageUrl = "https://images.unsplash.com/photo-1547592166-23ac45744acd?q=80&w=800&auto=format&fit=crop";
      else if (category.includes("sauce")) imageUrl = "https://images.unsplash.com/photo-1472476443507-c7a5948772fc?q=80&w=800&auto=format&fit=crop";
      else imageUrl = "https://images.unsplash.com/photo-1553530666-ba11a7da3888?q=80&w=800&auto=format&fit=crop";
    } else if (generatedUrl) {
      imageUrl = generatedUrl;
    }
    
    return { ...blend, imageUrl };
  });

  const isStillGenerating = (data?.blends ?? []).some(
    (b) => !blendImages[b.id] && blendImages[b.id] !== "FAILED"
  );

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <LinearGradient
        colors={[colors.gradientStart, colors.gradientEnd]}
        style={[styles.header, { paddingTop: topPad + 16 }]}
      >
        <Text style={styles.headerTitle}>BlendSmart</Text>
        <Text style={styles.headerSubtitle}>What's in your fridge?</Text>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad + 100 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ADD INGREDIENTS</Text>

          <View style={[styles.inputRow, { borderColor: colors.border, borderRadius: colors.radius / 2 }]}>
            <TextInput
              style={[styles.input, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}
              placeholder="Type an ingredient..."
              placeholderTextColor={colors.mutedForeground}
              value={inputText}
              onChangeText={setInputText}
              onKeyPress={handleKeyPress}
              onSubmitEditing={handleSubmitEditing}
              returnKeyType="done"
              blurOnSubmit={false}
            />
            <Pressable
              onPress={() => addIngredient(inputText)}
              style={[styles.addBtn, { backgroundColor: colors.primary, borderRadius: colors.radius / 2 }]}
            >
              <Feather name="plus" size={18} color="#fff" />
            </Pressable>
          </View>

          {ingredients.length > 0 && (
            <View style={styles.tags}>
              {ingredients.map((item) => (
                <IngredientTag key={item} label={item} onRemove={() => removeIngredient(item)} />
              ))}
            </View>
          )}

          {ingredients.length === 0 && (
            <View style={styles.emptyIngredients}>
              <Feather name="inbox" size={28} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Add at least one ingredient to get started
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>HEALTH GOAL (OPTIONAL)</Text>
          <View style={styles.goalsGrid}>
            {GOAL_OPTIONS.map((goal) => {
              const active = selectedGoal === goal;
              return (
                <Pressable
                  key={goal}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSelectedGoal(active ? null : goal);
                  }}
                  style={[
                    styles.goalChip,
                    {
                      borderRadius: 20,
                      backgroundColor: active ? colors.primary : colors.secondary,
                      borderWidth: 1.5,
                      borderColor: active ? colors.primary : "transparent",
                    },
                  ]}
                >
                  <Text style={[styles.goalText, { color: active ? colors.primaryForeground : colors.foreground }]}>
                    {goal}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Dietary Filters */}
        <View style={[styles.card, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Pressable
            style={styles.dietaryHeader}
            onPress={() => setShowDietary((v) => !v)}
          >
            <View style={styles.dietaryTitleRow}>
              <Text style={[styles.sectionLabel, { color: colors.mutedForeground, marginBottom: 0 }]}>
                DIETARY FILTERS
              </Text>
              {dietaryFilters.length > 0 && (
                <View style={[styles.filterCount, { backgroundColor: colors.primary }]}>
                  <Text style={styles.filterCountText}>{dietaryFilters.length}</Text>
                </View>
              )}
            </View>
            <Feather
              name={showDietary ? "chevron-up" : "chevron-down"}
              size={16}
              color={colors.mutedForeground}
            />
          </Pressable>

          {showDietary && (
            <View style={[styles.goalsGrid, { marginTop: 12 }]}>
              {DIETARY_OPTIONS.map((filter) => {
                const active = hasFilter(filter);
                return (
                  <Pressable
                    key={filter}
                    onPress={() => {
                      Haptics.selectionAsync();
                      toggleFilter(filter);
                    }}
                    style={[
                      styles.goalChip,
                      {
                        borderRadius: 20,
                        backgroundColor: active ? colors.primary : colors.secondary,
                        borderWidth: 1.5,
                        borderColor: active ? colors.primary : "transparent",
                      },
                    ]}
                  >
                    <Text style={[styles.goalText, { color: active ? colors.primaryForeground : colors.foreground }]}>
                      {filter}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        <Pressable
          onPress={handleBlend}
          disabled={ingredients.length === 0 || isFetching}
          style={({ pressed }) => [
            styles.blendBtn,
            {
              borderRadius: colors.radius,
              opacity: ingredients.length === 0 ? 0.5 : pressed ? 0.85 : 1,
              transform: [{ scale: pressed ? 0.97 : 1 }],
            },
          ]}
        >
          <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            style={[styles.blendBtnInner, { borderRadius: colors.radius }]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            {isFetching ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Feather name="zap" size={20} color="#fff" />
                <Text style={styles.blendBtnText}>Generate Blends</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>

        {isError && (
          <View style={[styles.errorBox, { backgroundColor: "#FEE2E2", borderRadius: colors.radius }]}>
            <Feather name="alert-circle" size={16} color="#EF4444" />
            <Text style={styles.errorText}>Could not get suggestions. Please try again.</Text>
          </View>
        )}

        {blendsWithImages.length > 0 && (
          <View>
            <View style={styles.resultsHeader}>
              <Text style={[styles.resultsLabel, { color: colors.foreground }]}>
                {blendsWithImages.length} Blends For You
              </Text>
              {isStillGenerating && (
                <View style={styles.imagingBadge}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={[styles.imagingText, { color: colors.mutedForeground }]}>
                    Generating images…
                  </Text>
                </View>
              )}
            </View>
            {blendsWithImages.map((blend) => (
              <BlendCard key={blend.id} blend={blend} />
            ))}
          </View>
        )}

        {triggerSuggest && !isFetching && (!data?.blends || data.blends.length === 0) && !isError && (
          <View style={[styles.emptyBox, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
            <Feather name="coffee" size={32} color={colors.mutedForeground} />
            <Text style={[styles.emptyBoxText, { color: colors.mutedForeground }]}>
              No suggestions yet. Try different ingredients!
            </Text>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#fff",
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 15,
    color: "rgba(255,255,255,0.8)",
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  scroll: { flex: 1 },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  card: {
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 4,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    overflow: "hidden",
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  addBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  emptyIngredients: {
    alignItems: "center",
    paddingVertical: 20,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    textAlign: "center",
    fontFamily: "Inter_400Regular",
  },
  goalsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  goalChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  goalText: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  dietaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dietaryTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  filterCount: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  filterCountText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  blendBtn: {
    overflow: "hidden",
    marginTop: 4,
  },
  blendBtnInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
  },
  blendBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 14,
  },
  errorText: {
    color: "#EF4444",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  resultsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    marginTop: 4,
  },
  resultsLabel: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  imagingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  imagingText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  emptyBox: {
    alignItems: "center",
    gap: 10,
    padding: 32,
  },
  emptyBoxText: {
    fontSize: 14,
    textAlign: "center",
    fontFamily: "Inter_400Regular",
  },
});

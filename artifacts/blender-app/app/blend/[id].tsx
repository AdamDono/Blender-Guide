import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { BlendRecipe } from "@workspace/api-client-react";

import { useRatings } from "@/context/RatingsContext";
import { useSavedBlends } from "@/context/SavedBlendsContext";
import { useColors } from "@/hooks/useColors";

export default function BlendDetailScreen() {
  const { data } = useLocalSearchParams<{ id: string; data: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isSaved, toggleSave } = useSavedBlends();

  let blend: BlendRecipe | null = null;
  try {
    if (data) blend = JSON.parse(data as string) as BlendRecipe;
  } catch {}

  if (!blend) {
    return (
      <View style={[styles.errorContainer, { backgroundColor: colors.background }]}>
        <Feather name="alert-circle" size={40} color={colors.mutedForeground} />
        <Text style={[styles.errorText, { color: colors.mutedForeground }]}>Blend not found</Text>
        <Pressable onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)")}>
          <Text style={[styles.backLink, { color: colors.primary }]}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const { getRating, setRating } = useRatings();
  const saved = isSaved(blend.id);
  const rating = getRating(blend.id);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const speedColors: Record<string, string> = {
    High: "#EF4444",
    "Medium-High": "#F97316",
    Medium: "#F59E0B",
    Low: "#22C55E",
  };

  const speedColor = speedColors[blend.speed] ?? colors.primary;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Hero image or gradient header */}
      <View style={[styles.heroContainer, { paddingTop: topPad }]}>
        {blend.imageUrl ? (
          <Image
            source={{ uri: `https://${process.env.EXPO_PUBLIC_DOMAIN}${blend.imageUrl}` }}
            style={styles.heroImage}
            contentFit="cover"
            transition={300}
          />
        ) : null}
        <LinearGradient
          colors={blend.imageUrl ? ["transparent", "rgba(0,0,0,0.72)"] : ["#1A8F5A", "#0D5C3A"]}
          style={styles.heroGradient}
        />
        {/* Info overlay at bottom of hero */}
        <View style={styles.heroOverlay}>
          <View style={[styles.categoryBadge, { backgroundColor: "rgba(255,255,255,0.25)" }]}>
            <Text style={styles.categoryText}>{blend.category}</Text>
          </View>
          <Text style={styles.blendName}>{blend.name}</Text>
          <Text style={styles.blendDescription}>{blend.description}</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Feather name="zap" size={14} color="rgba(255,255,255,0.8)" />
              <Text style={styles.statValue}>{blend.calories}</Text>
              <Text style={styles.statLabel}>cal</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Feather name="clock" size={14} color="rgba(255,255,255,0.8)" />
              <Text style={styles.statValue}>{blend.blendTime}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Feather name="activity" size={14} color="rgba(255,255,255,0.8)" />
              <Text style={styles.statValue}>{blend.speed}</Text>
              <Text style={styles.statLabel}>speed</Text>
            </View>
          </View>
        </View>

        {/* Nav buttons — rendered last so they sit above all other hero elements */}
        <View style={[styles.headerNav, { top: topPad + 12 }]}>
          <Pressable
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/(tabs)");
              }
            }}
            style={[styles.navBtn, { backgroundColor: "rgba(0,0,0,0.35)" }]}
          >
            <Feather name="arrow-left" size={20} color="#fff" />
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              toggleSave(blend!);
            }}
            style={[styles.navBtn, { backgroundColor: "rgba(0,0,0,0.35)" }]}
          >
            <Feather
              name="bookmark"
              size={20}
              color={saved ? "#FFD700" : "#fff"}
            />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.section, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Ingredients</Text>
          {blend.ingredients.map((ing, i) => (
            <View
              key={i}
              style={[
                styles.ingredientRow,
                {
                  borderBottomColor: colors.border,
                  borderBottomWidth: i < blend!.ingredients.length - 1 ? 1 : 0,
                },
              ]}
            >
              <View style={[styles.ingredientDot, { backgroundColor: colors.primary }]} />
              <Text style={[styles.ingredientName, { color: colors.foreground }]}>{ing.name}</Text>
              <Text style={[styles.ingredientAmount, { color: colors.mutedForeground }]}>
                {ing.amount} {ing.unit}
              </Text>
            </View>
          ))}
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Instructions</Text>
          <Text style={[styles.instructions, { color: colors.foreground }]}>{blend.instructions}</Text>

          <View style={[styles.speedBadge, { backgroundColor: speedColor + "18", borderRadius: 10 }]}>
            <Feather name="activity" size={14} color={speedColor} />
            <Text style={[styles.speedText, { color: speedColor }]}>Blend at {blend.speed} speed</Text>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Health Benefits</Text>
          <View style={styles.benefitsList}>
            {blend.benefits.map((benefit, i) => (
              <View
                key={i}
                style={[
                  styles.benefitItem,
                  { backgroundColor: colors.primary + "12", borderRadius: 10 },
                ]}
              >
                <Feather name="check-circle" size={15} color={colors.primary} />
                <Text style={[styles.benefitText, { color: colors.foreground }]}>{benefit}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Rating */}
        <View style={[styles.section, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Rate This Blend</Text>
          <Text style={[styles.ratingSubtitle, { color: colors.mutedForeground }]}>
            Have you tried it? Let us know how it went.
          </Text>
          <View style={styles.ratingRow}>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setRating(blend!.id, rating === "up" ? null : "up");
              }}
              style={[
                styles.ratingBtn,
                {
                  backgroundColor: rating === "up" ? "#22C55E" : colors.secondary,
                  borderRadius: colors.radius,
                  flex: 1,
                },
              ]}
            >
              <Feather name="thumbs-up" size={22} color={rating === "up" ? "#fff" : colors.foreground} />
              <Text style={[styles.ratingBtnText, { color: rating === "up" ? "#fff" : colors.foreground }]}>
                Loved it
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setRating(blend!.id, rating === "down" ? null : "down");
              }}
              style={[
                styles.ratingBtn,
                {
                  backgroundColor: rating === "down" ? "#EF4444" : colors.secondary,
                  borderRadius: colors.radius,
                  flex: 1,
                },
              ]}
            >
              <Feather name="thumbs-down" size={22} color={rating === "down" ? "#fff" : colors.foreground} />
              <Text style={[styles.ratingBtnText, { color: rating === "down" ? "#fff" : colors.foreground }]}>
                Not for me
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  heroContainer: {
    height: 300,
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#1A8F5A",
  },
  heroImage: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  heroGradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  heroOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 8,
  },
  headerNav: {
    position: "absolute",
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  blendName: {
    fontSize: 26,
    fontWeight: "800",
    color: "#fff",
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  blendDescription: {
    fontSize: 14,
    color: "rgba(255,255,255,0.85)",
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  statItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  statDivider: {
    width: 1,
    height: 20,
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  scroll: { flex: 1 },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  section: {
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    marginBottom: 14,
  },
  ingredientRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 10,
  },
  ingredientDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  ingredientName: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    fontWeight: "500",
  },
  ingredientAmount: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  instructions: {
    fontSize: 14,
    lineHeight: 22,
    fontFamily: "Inter_400Regular",
    marginBottom: 14,
  },
  speedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignSelf: "flex-start",
  },
  speedText: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  benefitsList: {
    gap: 8,
  },
  benefitItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
  },
  benefitText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    fontWeight: "500",
    flex: 1,
  },
  ratingSubtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginBottom: 14,
    marginTop: -6,
  },
  ratingRow: {
    flexDirection: "row",
    gap: 10,
  },
  ratingBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
  },
  ratingBtnText: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  errorText: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  backLink: {
    fontSize: 15,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
});

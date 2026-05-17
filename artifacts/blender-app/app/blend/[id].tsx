import { Feather } from "@expo/vector-icons";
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
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { BlendRecipe } from "@workspace/api-client-react";

import { useRatings } from "@/context/RatingsContext";
import { useSavedBlends } from "@/context/SavedBlendsContext";
import { useColors } from "@/hooks/useColors";

export default function BlendDetailScreen() {
  const { id, data } = useLocalSearchParams<{ id: string; data: string }>();
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isSaved, toggleSave } = useSavedBlends();
  const { getRating, setRating } = useRatings();

  const blend = JSON.parse(data) as BlendRecipe;
  
  // Safety guards for data formats
  const safeIngredients = Array.isArray(blend.ingredients) ? blend.ingredients : [];
  const safeInstructions = Array.isArray(blend.instructions) 
    ? blend.instructions 
    : typeof blend.instructions === 'string' 
      ? (blend.instructions as string).split('\n').filter(s => s.trim())
      : [];
  const safeBenefits = Array.isArray(blend.benefits) ? blend.benefits : [];
  const safeRecommendations = Array.isArray(blend.recommendations) ? blend.recommendations : [];

  const saved = isSaved(blend.id);
  const rating = getRating(blend.id);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };
  const handleToggleSave = () => toggleSave(blend);

  const speedColors: Record<string, string> = {
    Low: "#22C55E",
    Medium: "#F59E0B",
    High: "#EF4444",
    Pulse: "#8B5CF6",
  };

  const speedColor = speedColors[blend.speed] ?? colors.primary;

  // Foolproof URL Builder
  const getImageUrl = () => {
    if (!blend.imageUrl) return null;
    if (blend.imageUrl.startsWith("http")) return blend.imageUrl;
    const apiBase = process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000";
    const cleanPath = blend.imageUrl.startsWith("/") ? blend.imageUrl : `/${blend.imageUrl}`;
    return `${apiBase}${cleanPath}`;
  };

  const imageUri = getImageUrl();

  const topPad = Platform.OS === "web" ? 20 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={{ paddingBottom: 40 }}
        stickyHeaderIndices={[1]}
      >
        <View style={styles.hero}>
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={styles.heroImage}
              contentFit="cover"
              transition={500}
            />
          ) : (
            <LinearGradient
              colors={[colors.primary, colors.gradientEnd]}
              style={styles.heroPlaceholder}
            >
              <Feather name="droplet" size={60} color="#fff" />
            </LinearGradient>
          )}

          {/* Dynamic Gradient Overlays */}
          <LinearGradient
            colors={["rgba(0,0,0,0.4)", "transparent", "rgba(0,0,0,0.8)"]}
            style={styles.heroOverlay}
          />
          
          <View style={[styles.navBar, { top: topPad + 10 }]}>
            <Pressable onPress={handleBack} style={styles.iconBtn}>
              <Feather name="arrow-left" size={22} color="#fff" />
            </Pressable>
            <Pressable onPress={handleToggleSave} style={styles.iconBtn}>
              <Feather name="bookmark" size={22} color={saved ? colors.primary : "#fff"} />
            </Pressable>
          </View>

          <View style={styles.heroTitleContainer}>
            <View style={[styles.categoryBadge, { backgroundColor: colors.primary + "CC" }]}>
              <Text style={styles.categoryText}>{blend.category}</Text>
            </View>
            <Text style={styles.heroTitle}>{blend.name}</Text>
          </View>
        </View>

        <View style={styles.content}>
          <Animated.View entering={FadeInDown.duration(400)}>
            <View style={styles.header}>
              <View style={[styles.categoryBadge, { backgroundColor: colors.primary + "15" }]}>
                <Text style={[styles.categoryText, { color: colors.primary }]}>{blend.category}</Text>
              </View>
              <Text style={[styles.title, { color: colors.foreground }]}>{blend.name}</Text>
              <Text style={[styles.description, { color: colors.mutedForeground }]}>
                {blend.description}
              </Text>
            </View>

            <View style={styles.statsRow}>
              <View style={[styles.statItem, { backgroundColor: colors.secondary }]}>
                <Feather name="clock" size={16} color={colors.primary} />
                <Text style={[styles.statVal, { color: colors.foreground }]}>{blend.blendTime}</Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Time</Text>
              </View>
              <View style={[styles.statItem, { backgroundColor: colors.secondary }]}>
                <Feather name="zap" size={16} color={colors.primary} />
                <Text style={[styles.statVal, { color: colors.foreground }]}>{blend.calories}</Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Calories</Text>
              </View>
              <View style={[styles.statItem, { backgroundColor: colors.secondary }]}>
                <Feather name="activity" size={16} color={colors.primary} />
                <Text style={[styles.statVal, { color: speedColor }]}>
                  {blend.speed}
                </Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Speed</Text>
              </View>
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Ingredients</Text>
            <View style={styles.ingredientsList}>
              {safeIngredients.map((item, idx) => {
                // Handle both simple strings and detailed ingredient objects
                const label = typeof item === 'string' 
                  ? item 
                  : `${item.amount || ''} ${item.unit || ''} ${item.name || ''}`.trim();
                
                return (
                  <View key={idx} style={[styles.ingredientItem, { borderBottomColor: colors.border }]}>
                    <View style={[styles.bullet, { backgroundColor: colors.primary }]} />
                    <Text style={[styles.ingredientText, { color: colors.foreground }]}>{label}</Text>
                  </View>
                );
              })}
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(300).duration(400)} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Instructions</Text>
            {safeInstructions.map((step, idx) => (
              <View key={idx} style={styles.stepItem}>
                <View style={[styles.stepNumber, { backgroundColor: colors.primary }]}>
                  <Text style={styles.stepNumberText}>{idx + 1}</Text>
                </View>
                <Text style={[styles.stepText, { color: colors.foreground }]}>{step}</Text>
              </View>
            ))}
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(350).duration(400)} style={styles.section}>
            {safeRecommendations.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Pro Tips & Add-ons</Text>
                <View style={[styles.tipBox, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "30" }]}>
                  {safeRecommendations.map((tip, idx) => (
                    <View key={idx} style={styles.tipItem}>
                      <Feather name="star" size={16} color={colors.primary} />
                      <Text style={[styles.tipText, { color: colors.foreground }]}>{tip}</Text>
                    </View>
                  ))}
                </View>
              </>
            )}
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(400).duration(400)} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Health Benefits</Text>
            <View style={[styles.benefitsBox, { backgroundColor: colors.primary + "08", borderColor: colors.primary + "20" }]}>
              {safeBenefits.map((benefit, idx) => (
                <View key={idx} style={styles.benefitItem}>
                  <Feather name="check-circle" size={14} color={colors.primary} />
                  <Text style={[styles.benefitText, { color: colors.foreground }]}>{benefit}</Text>
                </View>
              ))}
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(500).duration(400)} style={styles.ratingSection}>
            <Text style={[styles.ratingTitle, { color: colors.mutedForeground }]}>WAS THIS BLEND GOOD?</Text>
            <View style={styles.ratingButtons}>
              <Pressable
                onPress={() => setRating(blend.id, rating === "up" ? null : "up")}
                style={[
                  styles.ratingBtn,
                  { backgroundColor: rating === "up" ? "#22C55E" : colors.secondary }
                ]}
              >
                <Feather name="thumbs-up" size={20} color={rating === "up" ? "#fff" : colors.foreground} />
              </Pressable>
              <Pressable
                onPress={() => setRating(blend.id, rating === "down" ? null : "down")}
                style={[
                  styles.ratingBtn,
                  { backgroundColor: rating === "down" ? "#EF4444" : colors.secondary }
                ]}
              >
                <Feather name="thumbs-down" size={20} color={rating === "down" ? "#fff" : colors.foreground} />
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: { height: 400, width: "100%" },
  heroImage: { flex: 1 },
  heroPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  heroOverlay: { 
    position: "absolute", 
    top: 0, 
    left: 0, 
    right: 0, 
    bottom: 0 
  },
  navBar: { 
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row", 
    justifyContent: "space-between", 
    paddingHorizontal: 16 
  },
  heroTitleContainer: {
    position: "absolute",
    bottom: 40,
    left: 20,
    right: 20,
    gap: 8,
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: "800",
    color: "#fff",
    fontFamily: "Inter_700Bold",
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
    backdropFilter: "blur(10px)",
  },
  content: {
    marginTop: -24,
    backgroundColor: "transparent",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 0,
  },
  header: { 
    paddingTop: 30,
    gap: 8, 
    marginBottom: 24 
  },
  categoryBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: { 
    fontSize: 11, 
    fontWeight: "700", 
    textTransform: "uppercase", 
    letterSpacing: 0.5,
    color: "#fff"
  },
  title: { fontSize: 28, fontWeight: "800", fontFamily: "Inter_700Bold" },
  description: { fontSize: 15, lineHeight: 22, fontFamily: "Inter_400Regular" },
  statsRow: { flexDirection: "row", gap: 12, marginBottom: 32 },
  statItem: { flex: 1, padding: 16, borderRadius: 20, alignItems: "center", gap: 4 },
  statVal: { fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  section: { marginBottom: 32 },
  sectionTitle: { fontSize: 20, fontWeight: "700", fontFamily: "Inter_700Bold", marginBottom: 16 },
  ingredientsList: { gap: 12 },
  ingredientItem: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 12, borderBottomWidth: 1 },
  bullet: { width: 6, height: 6, borderRadius: 3 },
  ingredientText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  stepItem: { flexDirection: "row", gap: 16, marginBottom: 20 },
  stepNumber: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  stepNumberText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  stepText: { flex: 1, fontSize: 15, lineHeight: 22, fontFamily: "Inter_400Regular" },
  benefitsBox: { padding: 20, borderRadius: 24, borderWidth: 1, gap: 12 },
  benefitItem: { flexDirection: "row", alignItems: "center", gap: 10 },
  benefitText: { fontSize: 14, fontWeight: "500", fontFamily: "Inter_600SemiBold" },
  tipBox: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    gap: 12,
  },
  tipItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  tipText: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  nutritionCard: {
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 8,
    marginBottom: 16,
  },
  nutritionTitle: {
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    marginBottom: 16,
  },
  macrosRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  macroItem: {
    flex: 1,
    gap: 4,
  },
  macroVal: {
    fontSize: 18,
    fontWeight: "800",
    fontFamily: "Inter_700Bold",
  },
  macroLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  macroBar: {
    height: 4,
    borderRadius: 2,
    marginTop: 4,
    overflow: "hidden",
  },
  macroProgress: {
    height: "100%",
  },
  ratingSection: { alignItems: "center", paddingVertical: 20, gap: 16 },
  ratingTitle: { fontSize: 12, fontWeight: "700", letterSpacing: 1 },
  ratingButtons: { flexDirection: "row", gap: 16 },
  ratingBtn: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center" },
});

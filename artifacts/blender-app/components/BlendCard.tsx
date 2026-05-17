import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { BlendRecipe } from "@workspace/api-client-react";

import { useRatings } from "@/context/RatingsContext";
import { useSavedBlends } from "@/context/SavedBlendsContext";
import { useColors } from "@/hooks/useColors";

interface BlendCardProps {
  blend: BlendRecipe;
  compact?: boolean;
}

const CATEGORY_ICONS: Record<string, string> = {
  Smoothie: "droplet",
  Juice: "zap",
  Soup: "thermometer",
  Sauce: "layers",
  "Nut Butter": "circle",
};

const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000";

export function BlendCard({ blend, compact = false }: BlendCardProps) {
  const colors = useColors();
  const router = useRouter();
  const { isSaved, toggleSave } = useSavedBlends();
  const { getRating } = useRatings();
  const saved = isSaved(blend.id);
  const rating = getRating(blend.id);

  const handleSave = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleSave(blend);
  };

  const handlePress = () => {
    router.push({ pathname: "/blend/[id]", params: { id: blend.id, data: JSON.stringify(blend) } });
  };

  const icon = (CATEGORY_ICONS[blend.category] ?? "droplet") as
    | "droplet"
    | "zap"
    | "thermometer"
    | "layers"
    | "circle";

  const getResolvedImageUrl = () => {
    if (!blend.imageUrl) {
      // SMART FALLBACK: If there's no imageUrl saved, check the generated folder on the server
      return `${API_URL}/blends/generated/${blend.id}.png`;
    }

    if (blend.imageUrl.startsWith("http")) {
      return blend.imageUrl;
    }

    // Handle relative paths from the backend
    const cleanPath = blend.imageUrl.startsWith("/") ? blend.imageUrl : `/${blend.imageUrl}`;
    return `${API_URL}${cleanPath}`;
  };

  const imageUri = getResolvedImageUrl();

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderRadius: colors.radius,
          opacity: pressed ? 0.94 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={[styles.image, { borderRadius: colors.radius }]}
          contentFit="cover"
          transition={400}
        />
      ) : (
        <LinearGradient
          colors={["#1A8F5A", "#0D5C3A"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.placeholder, { borderRadius: colors.radius }]}
        >
          <Feather name={icon} size={36} color="rgba(255,255,255,0.9)" style={styles.placeholderIcon} />
          <Text style={styles.placeholderLabel} numberOfLines={2}>
            {blend.name}
          </Text>
        </LinearGradient>
      )}

      <View style={styles.content}>
        <View style={styles.header}>
          <View style={[styles.categoryBadge, { backgroundColor: colors.primary + "18", borderRadius: 8 }]}>
            <Feather name={icon} size={12} color={colors.primary} />
            <Text style={[styles.categoryText, { color: colors.primary }]}>{blend.category}</Text>
          </View>
          <View style={styles.headerRight}>
            {rating === "up" && (
              <Feather name="thumbs-up" size={14} color="#22C55E" />
            )}
            {rating === "down" && (
              <Feather name="thumbs-down" size={14} color="#EF4444" />
            )}
            <Pressable onPress={handleSave} hitSlop={12}>
              <Feather
                name="bookmark"
                size={18}
                color={saved ? colors.primary : colors.mutedForeground}
              />
            </Pressable>
          </View>
        </View>

        <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
          {blend.name}
        </Text>

        {!compact && (
          <Text style={[styles.description, { color: colors.mutedForeground }]} numberOfLines={2}>
            {blend.description}
          </Text>
        )}

        <View style={styles.footer}>
          <View style={styles.stat}>
            <Feather name="clock" size={12} color={colors.mutedForeground} />
            <Text style={[styles.statText, { color: colors.mutedForeground }]}>{blend.blendTime}</Text>
          </View>
          <View style={styles.stat}>
            <Feather name="zap" size={12} color={colors.mutedForeground} />
            <Text style={[styles.statText, { color: colors.mutedForeground }]}>{blend.calories} cal</Text>
          </View>
          <View style={styles.stat}>
            <Feather name="layers" size={12} color={colors.mutedForeground} />
            <Text style={[styles.statText, { color: colors.mutedForeground }]}>
              {blend.ingredients.length} items
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    overflow: "hidden",
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  image: {
    width: 100,
    height: 100,
  },
  placeholder: {
    width: 100,
    height: 100,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 6,
  },
  placeholderIcon: {
    opacity: 0.9,
  },
  placeholderLabel: {
    fontSize: 9,
    fontWeight: "700",
    color: "rgba(255,255,255,0.85)",
    textAlign: "center",
  },
  content: {
    flex: 1,
    padding: 12,
    gap: 5,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  name: {
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  description: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: "Inter_400Regular",
  },
  footer: {
    flexDirection: "row",
    gap: 10,
    marginTop: 2,
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  statText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  macrosPreview: {
    flexDirection: "row",
    gap: 6,
    marginLeft: 'auto',
  },
  macroMini: {
    fontSize: 10,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
});

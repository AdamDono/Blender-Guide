import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { BlendRecipe } from "@workspace/api-client-react";

import { useSavedBlends } from "@/context/SavedBlendsContext";
import { useColors } from "@/hooks/useColors";

interface BlendCardProps {
  blend: BlendRecipe;
  compact?: boolean;
}

export function BlendCard({ blend, compact = false }: BlendCardProps) {
  const colors = useColors();
  const router = useRouter();
  const { isSaved, toggleSave } = useSavedBlends();
  const saved = isSaved(blend.id);

  const handleSave = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleSave(blend);
  };

  const handlePress = () => {
    router.push({ pathname: "/blend/[id]", params: { id: blend.id, data: JSON.stringify(blend) } });
  };

  const categoryIcons: Record<string, string> = {
    Smoothie: "droplet",
    Juice: "zap",
    Soup: "thermometer",
    Sauce: "layers",
    "Nut Butter": "circle",
  };

  const icon = (categoryIcons[blend.category] ?? "droplet") as
    | "droplet"
    | "zap"
    | "thermometer"
    | "layers"
    | "circle";

  const imageUri = blend.imageUrl
    ? `https://${process.env.EXPO_PUBLIC_DOMAIN}${blend.imageUrl}`
    : null;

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
      {/* Image or color band */}
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={[styles.image, { borderRadius: colors.radius }]}
          contentFit="cover"
          transition={300}
        />
      ) : (
        <View style={[styles.colorBlock, { backgroundColor: blend.color + "33", borderRadius: colors.radius }]}>
          <Feather name={icon} size={28} color={blend.color} />
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.header}>
          <View style={[styles.categoryBadge, { backgroundColor: blend.color + "22", borderRadius: 8 }]}>
            <Feather name={icon} size={12} color={blend.color} />
            <Text style={[styles.categoryText, { color: blend.color }]}>{blend.category}</Text>
          </View>
          <Pressable onPress={handleSave} hitSlop={12}>
            <Feather
              name="bookmark"
              size={18}
              color={saved ? colors.primary : colors.mutedForeground}
            />
          </Pressable>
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
              {blend.ingredients.length} ingredients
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
    width: 90,
    height: 90,
    borderRadius: 0,
  },
  colorBlock: {
    width: 90,
    height: 90,
    alignItems: "center",
    justifyContent: "center",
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
});

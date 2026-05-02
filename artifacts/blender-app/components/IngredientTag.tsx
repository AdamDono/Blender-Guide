import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import { useColors } from "@/hooks/useColors";

interface IngredientTagProps {
  label: string;
  onRemove: () => void;
}

export function IngredientTag({ label, onRemove }: IngredientTagProps) {
  const colors = useColors();

  const handleRemove = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onRemove();
  };

  return (
    <Pressable
      onPress={handleRemove}
      style={[
        styles.tag,
        {
          backgroundColor: colors.primary + "18",
          borderColor: colors.primary + "40",
          borderRadius: colors.radius / 2,
        },
      ]}
    >
      <Text style={[styles.label, { color: colors.primary }]}>{label}</Text>
      <Feather name="x" size={12} color={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
});

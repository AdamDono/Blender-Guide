import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBlendHistory } from "@/context/BlendHistoryContext";
import { useColors } from "@/hooks/useColors";
import { BlendCard } from "@/components/BlendCard";

function formatDate(ts: number): string {
  const d = new Date(ts);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { sessions, clearHistory } = useBlendHistory();
  const router = useRouter();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  const grouped = sessions.reduce<Record<string, typeof sessions>>((acc, session) => {
    const label = formatDate(session.timestamp);
    if (!acc[label]) acc[label] = [];
    acc[label].push(session);
    return acc;
  }, {});

  const sections = Object.entries(grouped).map(([title, data]) => ({ title, data }));

  const handleClear = () => {
    Alert.alert("Clear History", "Remove all blend history?", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: clearHistory },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.gradientStart, colors.gradientEnd]}
        style={[styles.header, { paddingTop: topPad + 16 }]}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>History</Text>
            <Text style={styles.headerSubtitle}>
              {sessions.length} session{sessions.length !== 1 ? "s" : ""}
            </Text>
          </View>
          {sessions.length > 0 && (
            <Pressable onPress={handleClear} style={styles.clearBtn}>
              <Feather name="trash-2" size={16} color="rgba(255,255,255,0.8)" />
              <Text style={styles.clearBtnText}>Clear</Text>
            </Pressable>
          )}
        </View>
      </LinearGradient>

      {sections.length === 0 ? (
        <View style={styles.empty}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.secondary, borderRadius: 40 }]}>
            <Feather name="clock" size={36} color={colors.mutedForeground} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No history yet</Text>
          <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
            Every time you generate blends, they'll appear here so you can revisit them.
          </Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(session) => session.id}
          contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 100 }]}
          showsVerticalScrollIndicator={false}
          renderSectionHeader={({ section }) => (
            <View style={[styles.sectionHeader, { backgroundColor: colors.background }]}>
              <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
                {section.title}
              </Text>
            </View>
          )}
          renderItem={({ item: session }) => (
            <View style={[styles.sessionCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
              <View style={styles.sessionHeader}>
                <View style={styles.sessionMeta}>
                  <Feather name="clock" size={13} color={colors.mutedForeground} />
                  <Text style={[styles.sessionTime, { color: colors.mutedForeground }]}>
                    {formatTime(session.timestamp)}
                  </Text>
                  <Text style={[styles.sessionDot, { color: colors.mutedForeground }]}>·</Text>
                  <Text style={[styles.sessionCount, { color: colors.mutedForeground }]}>
                    {session.blends.length} blend{session.blends.length !== 1 ? "s" : ""}
                  </Text>
                </View>
              </View>

              <View style={styles.ingredientTags}>
                {session.ingredients.map((ing) => (
                  <View
                    key={ing}
                    style={[styles.ingTag, { backgroundColor: colors.primary + "18", borderRadius: 8 }]}
                  >
                    <Text style={[styles.ingTagText, { color: colors.primary }]}>{ing}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.blendList}>
                {session.blends.map((blend) => (
                  <BlendCard key={blend.id} blend={blend} compact />
                ))}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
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
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    marginTop: 4,
  },
  clearBtnText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  list: { padding: 16, gap: 8 },
  sectionHeader: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  sessionCard: {
    padding: 14,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sessionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sessionMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  sessionTime: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  sessionDot: {
    fontSize: 12,
  },
  sessionCount: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  ingredientTags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 12,
  },
  ingTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  ingTagText: {
    fontSize: 11,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  blendList: { gap: 0 },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 14,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    fontFamily: "Inter_400Regular",
  },
});

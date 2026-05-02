import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export const DIETARY_OPTIONS = [
  "Vegan",
  "Vegetarian",
  "Keto",
  "Dairy-Free",
  "Gluten-Free",
  "High-Protein",
  "Nut-Free",
  "Low-Sugar",
] as const;

export type DietaryFilter = (typeof DIETARY_OPTIONS)[number];

interface PreferencesContextType {
  dietaryFilters: DietaryFilter[];
  toggleFilter: (filter: DietaryFilter) => void;
  hasFilter: (filter: DietaryFilter) => boolean;
}

const PreferencesContext = createContext<PreferencesContextType>({
  dietaryFilters: [],
  toggleFilter: () => {},
  hasFilter: () => false,
});

const STORAGE_KEY = "dietary_filters";

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [dietaryFilters, setDietaryFilters] = useState<DietaryFilter[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((data) => {
      if (data) {
        try { setDietaryFilters(JSON.parse(data)); } catch {}
      }
    });
  }, []);

  const toggleFilter = async (filter: DietaryFilter) => {
    const updated = dietaryFilters.includes(filter)
      ? dietaryFilters.filter((f) => f !== filter)
      : [...dietaryFilters, filter];
    setDietaryFilters(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const hasFilter = (filter: DietaryFilter) => dietaryFilters.includes(filter);

  return (
    <PreferencesContext.Provider value={{ dietaryFilters, toggleFilter, hasFilter }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}

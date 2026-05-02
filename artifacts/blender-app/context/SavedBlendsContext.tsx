import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

import type { BlendRecipe } from "@workspace/api-client-react";

interface SavedBlendsContextType {
  savedBlends: BlendRecipe[];
  isSaved: (id: string) => boolean;
  toggleSave: (blend: BlendRecipe) => void;
}

const SavedBlendsContext = createContext<SavedBlendsContextType>({
  savedBlends: [],
  isSaved: () => false,
  toggleSave: () => {},
});

const STORAGE_KEY = "saved_blends";

export function SavedBlendsProvider({ children }: { children: React.ReactNode }) {
  const [savedBlends, setSavedBlends] = useState<BlendRecipe[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((data) => {
      if (data) {
        try {
          setSavedBlends(JSON.parse(data));
        } catch {}
      }
    });
  }, []);

  const isSaved = (id: string) => savedBlends.some((b) => b.id === id);

  const toggleSave = async (blend: BlendRecipe) => {
    let updated: BlendRecipe[];
    if (isSaved(blend.id)) {
      updated = savedBlends.filter((b) => b.id !== blend.id);
    } else {
      updated = [blend, ...savedBlends];
    }
    setSavedBlends(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  return (
    <SavedBlendsContext.Provider value={{ savedBlends, isSaved, toggleSave }}>
      {children}
    </SavedBlendsContext.Provider>
  );
}

export function useSavedBlends() {
  return useContext(SavedBlendsContext);
}

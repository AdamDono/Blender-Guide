import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

import type { BlendRecipe } from "@workspace/api-client-react";

export interface HistorySession {
  id: string;
  timestamp: number;
  blends: BlendRecipe[];
  ingredients: string[];
}

interface BlendHistoryContextType {
  sessions: HistorySession[];
  addSession: (blends: BlendRecipe[], ingredients: string[]) => void;
  clearHistory: () => void;
}

const BlendHistoryContext = createContext<BlendHistoryContextType>({
  sessions: [],
  addSession: () => {},
  clearHistory: () => {},
});

const STORAGE_KEY = "blend_history";

export function BlendHistoryProvider({ children }: { children: React.ReactNode }) {
  const [sessions, setSessions] = useState<HistorySession[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((data) => {
      if (data) {
        try { setSessions(JSON.parse(data)); } catch {}
      }
    });
  }, []);

  const addSession = async (blends: BlendRecipe[], ingredients: string[]) => {
    const session: HistorySession = {
      id: `session-${Date.now()}`,
      timestamp: Date.now(),
      blends,
      ingredients,
    };
    const updated = [session, ...sessions].slice(0, 50);
    setSessions(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const clearHistory = async () => {
    setSessions([]);
    await AsyncStorage.removeItem(STORAGE_KEY);
  };

  return (
    <BlendHistoryContext.Provider value={{ sessions, addSession, clearHistory }}>
      {children}
    </BlendHistoryContext.Provider>
  );
}

export function useBlendHistory() {
  return useContext(BlendHistoryContext);
}

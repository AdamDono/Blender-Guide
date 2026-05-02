import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export type Rating = "up" | "down";

interface RatingsContextType {
  ratings: Record<string, Rating>;
  getRating: (id: string) => Rating | null;
  setRating: (id: string, rating: Rating | null) => void;
}

const RatingsContext = createContext<RatingsContextType>({
  ratings: {},
  getRating: () => null,
  setRating: () => {},
});

const STORAGE_KEY = "blend_ratings";

export function RatingsProvider({ children }: { children: React.ReactNode }) {
  const [ratings, setRatings] = useState<Record<string, Rating>>({});

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((data) => {
      if (data) {
        try { setRatings(JSON.parse(data)); } catch {}
      }
    });
  }, []);

  const getRating = (id: string): Rating | null => ratings[id] ?? null;

  const setRating = async (id: string, rating: Rating | null) => {
    const updated = { ...ratings };
    if (rating === null) {
      delete updated[id];
    } else {
      updated[id] = rating;
    }
    setRatings(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  return (
    <RatingsContext.Provider value={{ ratings, getRating, setRating }}>
      {children}
    </RatingsContext.Provider>
  );
}

export function useRatings() {
  return useContext(RatingsContext);
}

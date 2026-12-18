// src/contexts/AppStateContext.tsx
import { logger } from "@/src/utils/logger";

import { AppState } from "react-native";
import { createContext, useContext, useEffect, useState } from "react";

type AppStateContextValue = {
  isActive: boolean;
  isBackground: boolean;
  isInactive: boolean;
};

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [isActive, setIsActive] = useState(true);
  const [isBackground, setIsBackground] = useState(false);
  const [isInactive, setIsInactive] = useState(false);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      logger.log("[App State] changed to:", nextAppState);
      setIsActive(nextAppState === "active");
      setIsBackground(nextAppState === "background");
      setIsInactive(nextAppState === "inactive");
    });

    return () => {
      subscription.remove();
    };
  }, []);

  return (
    <AppStateContext.Provider value={{ isActive, isBackground, isInactive }}>
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error("useAppState must be used within an AppStateProvider");
  }
  return context;
}

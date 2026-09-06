import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark" | "system";

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  setTheme: () => {},
});

export const useTheme = () => useContext(ThemeContext);

export type { Theme }; // Export the Theme type

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setTheme] = useState<Theme>(() => {
    // Check if we're in browser environment before accessing localStorage
    if (typeof window !== "undefined") {
      try {
        // Clean up legacy conflicting keys
        localStorage.removeItem("fitfusion-theme");
        localStorage.removeItem("fitfusion-theme-light-default");

        const savedTheme = localStorage.getItem("theme") as Theme;
        if (savedTheme === "dark" || savedTheme === "light" || savedTheme === "system") {
          return savedTheme;
        }
      } catch (error) {
        console.warn("Failed to read theme from localStorage:", error);
      }
    }
    return "light";
  });

  // Apply theme effect
  useEffect(() => {
    if (typeof window === "undefined") return;
    
    try {
      const root = window.document.documentElement;

      let isDark = false;
      if (theme === "system") {
        isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      } else {
        isDark = theme === "dark";
      }

      root.classList.remove("light", "dark");
      if (isDark) {
        root.classList.add("dark");
        root.style.colorScheme = "dark";
      } else {
        root.classList.add("light");
        root.style.colorScheme = "light";
      }

      localStorage.setItem("theme", theme);
      // Clean up legacy keys
      localStorage.removeItem("fitfusion-theme");
      localStorage.removeItem("fitfusion-theme-light-default");
    } catch (error) {
      console.warn("Failed to apply theme:", error);
    }
  }, [theme]);

  // Listen for system theme changes
  useEffect(() => {
    if (typeof window === "undefined" || theme !== "system") return;

    try {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

      const handleChange = () => {
        const root = window.document.documentElement;
        const isDark = mediaQuery.matches;
        root.classList.remove("light", "dark");
        if (isDark) {
          root.classList.add("dark");
          root.style.colorScheme = "dark";
        } else {
          root.classList.add("light");
          root.style.colorScheme = "light";
        }
      };

      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    } catch (error) {
      console.warn("Failed to set up system theme listener:", error);
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

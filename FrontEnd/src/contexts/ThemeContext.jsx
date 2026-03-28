import React, { createContext, useContext, useState, useEffect } from "react";

const ThemeContext = createContext();

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "dark");
  const [primaryColor, setPrimaryColor] = useState(localStorage.getItem("primaryColor") || "indigo");

  useEffect(() => {
    localStorage.setItem("theme", theme);
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
    } else {
      root.classList.add("light");
      root.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("primaryColor", primaryColor);
    const root = document.documentElement;
    // Remove previous color classes
    ["theme-indigo", "theme-cyan", "theme-purple", "theme-green", "theme-orange"].forEach(c => root.classList.remove(c));
    root.classList.add(`theme-${primaryColor}`);
  }, [primaryColor]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, primaryColor, setPrimaryColor }}>
      {children}
    </ThemeContext.Provider>
  );
};

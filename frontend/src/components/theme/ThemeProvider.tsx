import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Moon, Sun } from "lucide-react";
type Theme = "light" | "dark";
const ThemeContext = createContext<{ theme: Theme; toggle: () => void } | null>(null);
const key = "localworker-theme";
function initialTheme(): Theme {
  try { const saved = localStorage.getItem(key); if (saved === "light" || saved === "dark") return saved; } catch { /* storage unavailable */ }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    try { localStorage.setItem(key, theme); } catch { /* storage unavailable */ }
  }, [theme]);
  return <ThemeContext.Provider value={{ theme, toggle: () => setTheme(t => t === "light" ? "dark" : "light") }}>{children}</ThemeContext.Provider>;
}
export function ThemeToggle({ floating = false }: { floating?: boolean }) {
  const context = useContext(ThemeContext);
  if (!context) return null;
  const dark = context.theme === "dark";
  return <button type="button" onClick={context.toggle} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"} className={`lw-theme-toggle ${floating ? "lw-theme-floating" : ""}`}>
    {dark ? <Sun size={19} /> : <Moon size={19} />}
  </button>;
}

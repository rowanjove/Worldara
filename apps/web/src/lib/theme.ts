export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'worldara_theme';

/**
 * 获取当前主题偏好。
 * 遵循“默认浅色，不随系统”原则：
 * 1. 优先读取用户在 localStorage 中显式保存的设置 ('light' | 'dark')；
 * 2. 若未设置，严格回退为 'light'，绝不读取 prefers-color-scheme 系统深色偏好。
 */
export function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // localStorage 不可用时静默降级
  }
  return 'light';
}

/**
 * 应用并持久化主题到 document.documentElement 及 localStorage。
 */
export function applyTheme(theme: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore
  }
  document.documentElement.setAttribute('data-theme', theme);
}

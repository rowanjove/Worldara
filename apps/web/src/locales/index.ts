import { zhCN, type Translations } from './zh-CN';
import { enUS } from './en-US';

export type LocaleKey = 'zh-CN' | 'en-US';
export type { Translations };

export const locales: Record<LocaleKey, Translations> = {
  'zh-CN': zhCN,
  'en-US': enUS,
};

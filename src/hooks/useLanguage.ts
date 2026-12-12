import { useCallback, useEffect, useMemo } from 'react'
import type { Language, TranslateFn } from '../i18n/translations.ts'
import { createTranslator } from '../i18n/translations.ts'
import { updateSettings } from '../services/settingsService.ts'
import { useSettings } from './useSettings.ts'

export interface UseLanguageResult {
  language: Language
  t: TranslateFn
  setLanguage: (language: Language) => Promise<void>
}

export function useLanguage(): UseLanguageResult {
  const settings = useSettings()
  const language: Language = settings?.language === 'en' ? 'en' : 'id'
  const t = useMemo(() => createTranslator(language), [language])

  const setLanguage = useCallback(async (next: Language) => {
    await updateSettings({ language: next })
  }, [])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  return { language, t, setLanguage }
}

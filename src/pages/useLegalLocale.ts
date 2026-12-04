import { useState } from 'react'

type LegalLocale = 'de' | 'en'

export function useLegalLocale() {
  const [selectedLocale, setSelectedLocale] = useState<LegalLocale | null>(null)
  const locale = selectedLocale ?? 'de'

  function selectLocale(nextLocale: LegalLocale) {
    setSelectedLocale((currentLocale) => (nextLocale === (currentLocale ?? 'de') ? currentLocale : nextLocale))
  }

  return { locale, selectLocale, hasChangedLocale: selectedLocale !== null }
}

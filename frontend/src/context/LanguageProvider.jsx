
import { LanguageContext } from './LanguageContext'

export function LanguageProvider({ children }) {
  const language = 'en'

  const changeLanguage = () => {
    // WasteWise uses English throughout the application.
  }

  return (
    <LanguageContext.Provider value={{ language, changeLanguage }}>
      {children}
    </LanguageContext.Provider>
  )
}

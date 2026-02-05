'use client'

import { useState } from 'react'
import { ChevronDown, Check } from 'lucide-react'
import { useI18n } from '@/lib/i18n/context'
import { locales, localeNames, Locale } from '@/lib/i18n/config'
import { AnimatePresence, motion } from 'framer-motion'

export function LanguageSelector() {
  const { locale, setLocale } = useI18n()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="text-sm text-gray-600 hover:text-gray-800 flex items-center gap-1 transition-colors"
      >
        {localeNames[locale]} <ChevronDown className="w-3.5 h-3.5" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />

            {/* Dropdown */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50 max-h-[400px] overflow-y-auto"
            >
              {locales.map((loc) => (
                <button
                  key={loc}
                  onClick={() => {
                    setLocale(loc)
                    setIsOpen(false)
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-gray-50 transition-colors flex items-center justify-between group"
                >
                  <span className={`text-sm ${locale === loc ? 'font-medium text-gray-900' : 'text-gray-700'}`}>
                    {localeNames[loc]}
                  </span>
                  {locale === loc && (
                    <Check className="w-4 h-4 text-blue-500" />
                  )}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

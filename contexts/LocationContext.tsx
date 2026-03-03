'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

type LocationMode = 'local' | 'national'

type LocationContextType = {
  mode: LocationMode
  setMode: (mode: LocationMode) => void
  toggleMode: () => void
  userUniversity: string
  isLocal: boolean
  isNational: boolean
}

const LocationContext = createContext<LocationContextType | null>(null)

type LocationProviderProps = {
  children: ReactNode
  userUniversity: string
}

const STORAGE_KEY = 'edupreneur-location-mode'

export function LocationProvider({ children, userUniversity }: LocationProviderProps) {
  const [mode, setModeState] = useState<LocationMode>('local')
  const [isHydrated, setIsHydrated] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as LocationMode | null
    if (stored === 'local' || stored === 'national') {
      setModeState(stored)
    }
    setIsHydrated(true)
  }, [])

  const setMode = (newMode: LocationMode) => {
    setModeState(newMode)
    localStorage.setItem(STORAGE_KEY, newMode)
  }

  const toggleMode = () => {
    const newMode = mode === 'local' ? 'national' : 'local'
    setMode(newMode)
  }

  const value: LocationContextType = {
    mode,
    setMode,
    toggleMode,
    userUniversity,
    isLocal: mode === 'local',
    isNational: mode === 'national',
  }

  if (!isHydrated) {
    return (
      <LocationContext.Provider value={{ ...value, mode: 'local', isLocal: true, isNational: false }}>
        {children}
      </LocationContext.Provider>
    )
  }

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  )
}

export function useLocation() {
  const context = useContext(LocationContext)
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider')
  }
  return context
}

export function useLocationFilter() {
  const { mode, userUniversity, isLocal, isNational } = useLocation()

  const filterByUniversity = <T extends { university?: string | null }>(items: T[]): T[] => {
    if (isLocal) {
      return items.filter((item) => 
        item.university?.toLowerCase() === userUniversity.toLowerCase()
      )
    }
    return items
  }

  const filterByProfileUniversity = <T extends { profiles?: { university?: string | null } | null }>(
    items: T[]
  ): T[] => {
    if (isLocal) {
      return items.filter((item) => 
        item.profiles?.university?.toLowerCase() === userUniversity.toLowerCase()
      )
    }
    return items
  }

  return {
    mode,
    userUniversity,
    isLocal,
    isNational,
    filterByUniversity,
    filterByProfileUniversity,
  }
}

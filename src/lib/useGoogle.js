import { useEffect, useState } from 'react'
import { isGoogleProviderEnabled } from './supabase.js'

export function useGoogleReady() {
  const [ready, setReady] = useState(null)
  useEffect(() => {
    let active = true
    isGoogleProviderEnabled().then((value) => {
      if (active) setReady(value)
    })
    return () => {
      active = false
    }
  }, [])
  return ready
}

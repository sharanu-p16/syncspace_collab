import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

const AuthContext = createContext(null)

function buildFallbackProfile(authUser) {
  if (!authUser) return null
  const metaName = authUser.user_metadata?.full_name?.trim()
  const emailPrefix = authUser.email ? authUser.email.split('@')[0] : 'Member'
  return {
    id: authUser.id,
    full_name: metaName || emailPrefix,
    email: authUser.email || '',
  }
}

async function fetchUserProfile(authUser) {
  if (!authUser || !supabase) return null
  const fallback = buildFallbackProfile(authUser)
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .eq('id', authUser.id)
      .maybeSingle()

    if (error || !data) return fallback
    return {
      id: data.id || authUser.id,
      full_name: data.full_name?.trim() || fallback.full_name,
      email: data.email || fallback.email,
    }
  } catch {
    return fallback
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(supabase))

  useEffect(() => {
    if (!supabase) return undefined

    let active = true

    const initSession = async () => {
      try {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession()

        if (!active) return
        const currentUser = currentSession?.user ?? null
        setSession(currentSession ?? null)
        setUser(currentUser)

        if (currentUser) {
          const loadedProfile = await fetchUserProfile(currentUser)
          if (active) setProfile(loadedProfile)
        } else {
          setProfile(null)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    initSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      const nextUser = nextSession?.user ?? null
      setSession(nextSession ?? null)
      setUser(nextUser)

      if (nextUser) {
        setProfile((prev) =>
          prev?.id === nextUser.id ? prev : buildFallbackProfile(nextUser),
        )
        window.setTimeout(() => {
          fetchUserProfile(nextUser).then((loadedProfile) => {
            if (active && loadedProfile) setProfile(loadedProfile)
          })
        }, 0)
      } else {
        setProfile(null)
      }
      setLoading(false)
    })

    return () => {
      active = false
      subscription?.unsubscribe()
    }
  }, [])

  const signUp = async ({ fullName, email, password }) => {
    if (!supabase) {
      return {
        data: null,
        error: new Error(
          'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
        ),
      }
    }
    return supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    })
  }

  const signIn = async ({ email, password }) => {
    if (!supabase) {
      return {
        data: null,
        error: new Error(
          'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
        ),
      }
    }
    return supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
  }

  const signOut = async () => {
    if (!supabase) return { error: null }
    return supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        loading,
        signUp,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}

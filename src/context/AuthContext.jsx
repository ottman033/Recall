import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail, updateProfile } from 'firebase/auth'
import { auth, isFirebaseConfigured } from '../services/firebase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

const MESSAGES = {
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/email-already-in-use': 'An account with this email already exists. Try signing in.',
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
}
export const authError = (e) => MESSAGES[e.code] || 'Something went wrong. Please try again.'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(isFirebaseConfigured)

  useEffect(() => {
    if (!isFirebaseConfigured) return
    return onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false) })
  }, [])

  const value = {
    user, loading, configured: isFirebaseConfigured,
    login: (email, pw) => signInWithEmailAndPassword(auth, email, pw),
    register: async (email, pw, name) => {
      const cred = await createUserWithEmailAndPassword(auth, email, pw)
      if (name) await updateProfile(cred.user, { displayName: name })
    },
    logout: () => signOut(auth),
    resetPassword: (email) => sendPasswordResetEmail(auth, email),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

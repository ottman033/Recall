import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { initializeAppCheck, CustomProvider, ReCaptchaEnterpriseProvider, ReCaptchaV3Provider } from 'firebase/app-check'

const env = import.meta.env
const REQUIRED = ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'APP_ID'].map((k) => `VITE_FIREBASE_${k}`)

export const missingKeys = REQUIRED.filter((k) => !env[k])
export const isFirebaseConfigured = missingKeys.length === 0

export let app = null
export let auth = null
export let db = null
export let appCheckEnabled = false
export let appCheckMode = 'off' // 'debug' | 'recaptcha' | 'custom' | 'off'

if (isFirebaseConfigured) {
  app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  })

  // App Check must be initialized before other Firebase services are used.
  // Production: reCAPTCHA (Enterprise by default, or v3 with VITE_RECAPTCHA_TYPE=v3).
  // Development: the debug provider (VITE_APPCHECK_DEBUG=true).
  // Fallback: a custom provider backed by your own token endpoint.
  const siteKey = env.VITE_RECAPTCHA_SITE_KEY
  const tokenUrl = env.VITE_APPCHECK_TOKEN_URL
  const useDebug = env.DEV && env.VITE_APPCHECK_DEBUG === 'true'
  if (siteKey || tokenUrl || useDebug) {
    // Development only: `true` makes the SDK generate a debug token and print it in the
    // console. Register it under App Check > Apps > Manage debug tokens.
    // Vite strips this branch from production builds.
    if (useDebug) self.FIREBASE_APPCHECK_DEBUG_TOKEN = env.VITE_APPCHECK_DEBUG_TOKEN || true
    const provider = siteKey
      ? (env.VITE_RECAPTCHA_TYPE === 'v3' ? new ReCaptchaV3Provider(siteKey) : new ReCaptchaEnterpriseProvider(siteKey))
      : new CustomProvider({
          getToken: async () => {
            if (!tokenUrl) throw new Error('VITE_APPCHECK_TOKEN_URL is not set')
            const res = await fetch(tokenUrl, { credentials: 'include' })
            if (!res.ok) throw new Error('App Check token endpoint failed')
            const { token, expireTimeMillis } = await res.json()
            return { token, expireTimeMillis }
          },
        })
    initializeAppCheck(app, { provider, isTokenAutoRefreshEnabled: true })
    appCheckEnabled = true
    appCheckMode = useDebug ? 'debug' : siteKey ? 'recaptcha' : 'custom'
  }

  auth = getAuth(app)
  db = getFirestore(app)
}

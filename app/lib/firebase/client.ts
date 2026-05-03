'use client'

import { getApps, initializeApp, type FirebaseApp } from '@firebase/app'
import { getAuth, type Auth } from '@firebase/auth'

function readConfig() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  if (!apiKey || !authDomain || !projectId || !appId) {
    throw new Error(
      'Faltan variables NEXT_PUBLIC_FIREBASE_* en .env.local (apiKey, authDomain, projectId, appId).',
    )
  }
  return { apiKey, authDomain, projectId, appId }
}

let cachedApp: FirebaseApp | null = null
let cachedAuth: Auth | null = null

export function getFirebaseApp(): FirebaseApp {
  if (cachedApp) return cachedApp
  cachedApp = getApps()[0] ?? initializeApp(readConfig())
  return cachedApp
}

export function getFirebaseAuth(): Auth {
  if (cachedAuth) return cachedAuth
  cachedAuth = getAuth(getFirebaseApp())
  return cachedAuth
}

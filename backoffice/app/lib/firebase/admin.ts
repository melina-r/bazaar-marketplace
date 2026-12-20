import { initializeApp, getApps, cert, App, getApp } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';

let cachedAdminApp: App | null = null;

export function getAdminApp(): App {
  if (cachedAdminApp) return cachedAdminApp;

  if (getApps().length > 0) {
    cachedAdminApp = getApp();
    return cachedAdminApp;
  }

  const serviceAccountVar = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

  if (!serviceAccountVar) {
    throw new Error("Falta la variable de entorno FIREBASE_SERVICE_ACCOUNT_KEY");
  }

  try {
    const serviceAccount = JSON.parse(serviceAccountVar);

    cachedAdminApp = initializeApp({
      credential: cert(serviceAccount),
    });
    
    return cachedAdminApp;
  } catch (error) {
    console.error("Error al parsear el Service Account JSON:", error);
    throw error;
  }
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}
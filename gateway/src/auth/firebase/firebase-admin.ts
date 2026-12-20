import * as admin from 'firebase-admin';

export function getFirebaseAuth(): admin.auth.Auth {
  if (admin.apps.length === 0) {
    admin.initializeApp();
  }
  return admin.auth();
}

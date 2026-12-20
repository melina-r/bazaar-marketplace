# ADR — Authentication Flow

**Project:** Bazaar Mobile App
**Date:** 2026-04-10
**Status:** Decided

---

## Context

Bazaar uses Firebase Auth for authentication. The mobile app never communicates directly with microservices — all requests go through a single API Gateway. This document describes the exact authentication flow from the moment a user submits credentials on the mobile app until an authenticated request reaches a microservice backend. It also covers user registration and how Firebase credentials are distributed across the system.

---

## Decision

Authentication is split into two independent concerns:

- **Identity** is handled entirely by Firebase Auth. The mobile app authenticates the user directly against Firebase — the API Gateway and microservices are not involved in this step.
- **Authorization** is enforced at the API Gateway using the Firebase Admin SDK. Every inbound request must carry a valid Firebase ID Token. The gateway validates it and forwards user identity to microservices via internal headers. Microservices perform no auth logic of their own.

---

## Firebase Credentials

There are two completely separate sets of Firebase credentials used in this system. They have different sensitivity levels and are used by different parties.

### Frontend — Firebase Client Config

Used by the mobile app to initialize the Firebase client SDK. Stored in `.env` files as `EXPO_PUBLIC_*` variables.

```
EXPO_PUBLIC_FIREBASE_API_KEY=AIza...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123
```

Obtained from: **Firebase Console → Project Settings → Your apps → SDK setup and configuration**.

Despite looking like secrets, **these values are not sensitive**. The `apiKey` here is a public project identifier — it does not grant admin access and anyone can see it. Firebase's actual security is enforced by server-side rules, not by keeping this config private. They are still stored in `.env` files following the project convention, but leaking them is not a security incident.

Used in the app to initialize Firebase:

```typescript
// src/services/firebase.ts
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const app = initializeApp({
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
});

export const auth = getAuth(app);
```

### API Gateway — Service Account Private Key

Used by the backend team to initialize the Firebase Admin SDK on the gateway. This is a JSON file downloaded from **Firebase Console → Project Settings → Service accounts → Generate new private key**.

```json
{
  "type": "service_account",
  "project_id": "your-project-id",
  "private_key_id": "key-id",
  "private_key": "-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com",
  ...
}
```

**This is a real secret.** It must never be committed to git, never sent to the client, and never logged. It lives only on the gateway server, loaded as a server-side environment variable or from a secret manager.

### Summary

| | Frontend (mobile app) | API Gateway (backend) |
|---|---|---|
| What it is | Firebase client config | Service account private key |
| Where to get it | Firebase Console → Your apps | Firebase Console → Service accounts |
| Is it secret? | No — safe to expose | Yes — treat like a password |
| Where it lives | `.env` files via `EXPO_PUBLIC_*` | Server environment / secret manager |
| What it does | Initializes client SDK, allows login | Initializes Admin SDK, allows JWT verification |
| SDK it initializes | `firebase/app` (client) | `firebase-admin` (server) |

---

## Registration Flow

Registration creates two independent user records that must both exist for the system to work correctly.

```
MOBILE APP                    FIREBASE AUTH               API GATEWAY              MICROSERVICE
     |                              |                           |                        |
     |  1. User fills in            |                           |                        |
     |     email + password         |                           |                        |
     |                              |                           |                        |
     |  2. createUserWithEmailAndPassword()                     |                        |
     | ----------------------------->                           |                        |
     |                              |                           |                        |
     |                         Firebase creates                 |                        |
     |                         the user in its                  |                        |
     |                         own user store                   |                        |
     |                         and issues a JWT                 |                        |
     |                              |                           |                        |
     |  3. Returns UserCredential   |                           |                        |
     |     (includes ID Token)      |                           |                        |
     | <-----------------------------                           |                        |
     |                              |                           |                        |
     |  4. User is already          |                           |                        |
     |     logged in — token        |                           |                        |
     |     is immediately available |                           |                        |
     |                              |                           |                        |
     |  5. POST /users              |                           |                        |
     |     Authorization: Bearer <JWT>                          |                        |
     |     { displayName, ... }     |                           |                        |
     | --------------------------------------------------------->                        |
     |                              |                    6. Verify JWT                   |
     |                              |                       (same as login)              |
     |                              |                           |                        |
     |                              |                   7. Forward to ------------------>|
     |                              |                      users microservice            |
     |                              |                           |                   8. Create user record
     |                              |                           |                      in your own DB
     |                              |                           |                      using X-User-ID as PK
     |                              |                           |                        |
     |  10. Response                |                    9. Response <------------------|
     | <---------------------------------------------------------                        |
```

### Two Separate User Records

| | Firebase | Your database |
|---|---|---|
| What it stores | Email, password hash, UID | Everything else — name, avatar, address, preferences |
| Who creates it | Firebase automatically on `createUserWithEmailAndPassword` | Your users microservice when it receives `POST /users` |
| The link between them | The Firebase `uid` is stored as the primary key in your DB |

Firebase only knows the user exists. Your backend is what gives that user a profile.

### Mobile App Registration Code

```typescript
async function register(email: string, password: string, displayName: string) {
  // Step 1: create the user in Firebase
  const credential = await createUserWithEmailAndPassword(auth, email, password);

  // The user is now logged in — Firebase already issued a token
  try {
    const token = await credential.user.getIdToken();

    // Step 2: create the user profile in your own backend
    await fetch(`${API_GATEWAY_URL}/users`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ displayName }),
    });
  } catch (error) {
    // Backend failed — roll back by deleting the Firebase user
    // so the state stays consistent and the user can try again
    await credential.user.delete();
    throw error;
  }
}
```

The rollback on failure is important: if Firebase registration succeeds but `POST /users` fails, there would be a Firebase account with no profile record in the database. Deleting the Firebase user keeps both stores consistent and lets the user retry cleanly.

### Users Microservice

Receives a pre-validated request with `X-User-ID` already set by the gateway. Uses it as the primary key for the new user row — this is the permanent link to Firebase.

```typescript
// users microservice pseudocode
app.post('/users', async (req, res) => {
  const uid = req.headers['x-user-id'];   // guaranteed valid by gateway
  const { displayName } = req.body;

  const user = await db.users.create({ id: uid, displayName });
  res.status(201).json(user);
});
```

---

## Login Flow

```
MOBILE APP                    FIREBASE AUTH               API GATEWAY              MICROSERVICE
     |                              |                           |                        |
     |  1. User types               |                           |                        |
     |     email + password         |                           |                        |
     |                              |                           |                        |
     |  2. signInWithEmailAndPassword()                         |                        |
     | ----------------------------->                           |                        |
     |                              |                           |                        |
     |                         Firebase validates               |                        |
     |                         credentials against              |                        |
     |                         its own user store               |                        |
     |                              |                           |                        |
     |  3. Returns ID Token (JWT)   |                           |                        |
     | <-----------------------------                           |                        |
     |                              |                           |                        |
     |  4. Firebase SDK caches the token internally.            |                        |
     |     It will auto-refresh it before it expires (1h TTL). |                        |
     |                              |                           |                        |
     |  5. App needs data.          |                           |                        |
     |     getIdToken() retrieves   |                           |                        |
     |     current valid token.     |                           |                        |
     |     SDK refreshes if needed. |                           |                        |
     |                              |                           |                        |
     |  6. HTTP request to Gateway  |                           |                        |
     |     Authorization: Bearer <JWT>                          |                        |
     | --------------------------------------------------------->                        |
     |                              |                           |                        |
     |                              |                    7. Extract JWT                  |
     |                              |                       from header                  |
     |                              |                           |                        |
     |                              |                    8. Verify JWT signature         |
     |                              |                       using Firebase's             |
     |                              |                       public keys                  |
     |                              |                       (cached locally,             |
     |                              |                        no Firebase call)           |
     |                              |                           |                        |
     |                              |                    9. Check claims:                |
     |                              |                       - not expired                |
     |                              |                       - correct issuer             |
     |                              |                       - correct audience           |
     |                              |                           |                        |
     |                              |                   10. Attach user context          |
     |                              |                       to forwarded request:        |
     |                              |                       X-User-ID: uid              |
     |                              |                       X-User-Email: ...           |
     |                              |                           |                        |
     |                              |                   11. Route to correct ----------->|
     |                              |                       microservice                 |
     |                              |                       based on path               |
     |                              |                           |                   12. Service handles
     |                              |                           |                       request using
     |                              |                           |                       X-User-ID header.
     |                              |                           |                       No auth logic needed.
     |                              |                           |                        |
     |  15. Response                |                   14. Response  <-----------------|
     | <---------------------------------------------------------                        |
```

### Steps 1–3 — Login

The app calls `signInWithEmailAndPassword(email, password)`. This is a direct HTTPS call to Firebase's identity endpoint — the API Gateway is not involved. Firebase validates the credentials against its user store and returns an **ID Token**, a signed JWT with the following relevant claims:

```json
{
  "uid": "abc123",
  "email": "user@example.com",
  "email_verified": true,
  "iss": "https://securetoken.google.com/<project-id>",
  "aud": "<project-id>",
  "iat": 1712700000,
  "exp": 1712703600
}
```

The token has a 1-hour TTL.

### Step 4 — Token Storage and Lifecycle

The Firebase SDK manages the token internally. It handles persistence across app restarts and automatic refresh before expiry using a long-lived refresh token. **The app code never manages token storage or refresh manually.** `expo-secure-store` is reserved for any other sensitive data the app needs to persist locally — not for the Firebase token.

### Step 5 — Retrieving a Token Before a Request

Before every API call, the app retrieves the current valid token via `getIdToken()`. If the token is still valid it is returned immediately from cache. If it is near or past expiry the SDK silently exchanges the refresh token for a new ID token with no user interaction.

```typescript
// src/services/api.ts
const token = await auth.currentUser.getIdToken();
const response = await fetch(`${API_GATEWAY_URL}/products`, {
  headers: { Authorization: `Bearer ${token}` },
});
```

### Steps 6–9 — Gateway Validates the JWT

The gateway receives the request and extracts the `Authorization: Bearer <token>` header. It uses the Firebase Admin SDK to verify it:

```typescript
// Gateway-side (backend team responsibility)
const decodedToken = await admin.auth().verifyIdToken(token);
// decodedToken.uid → authenticated user's Firebase UID
```

Internally, `verifyIdToken` performs the following without a network call to Firebase:

1. Decodes the JWT header to identify the signing key.
2. Uses Firebase's public keys — fetched from Google's JWKS endpoint and cached locally for ~6 hours — to verify the cryptographic signature.
3. Validates the `exp`, `iss`, and `aud` claims.

If any check fails, the SDK throws and the gateway returns `401 Unauthorized`. The microservice is never reached.

### Steps 10–12 — Forwarding the Request to a Microservice

After successful validation, the gateway strips the `Authorization` header and injects internal headers that identify the authenticated user:

```
X-User-ID: abc123
X-User-Email: user@example.com
```

The gateway then routes the request to the correct microservice based on the request path. Microservices sit behind the gateway and receive only pre-validated requests. They trust the `X-User-ID` header and contain **no authentication logic**.

---

## Token Expiry During an Active Session

If the ID token expires while the user is using the app, the next call to `getIdToken()` transparently refreshes it using the refresh token. The user is never shown a login screen unless:

- The refresh token itself is revoked (e.g., the backend calls `revokeRefreshTokens` for that user).
- The user's Firebase account is disabled.

In those cases, `getIdToken()` throws and the app should redirect to the login screen and clear local state.

---

## Responsibilities

| Party | Responsibility |
|---|---|
| Mobile app | Call `createUserWithEmailAndPassword` or `signInWithEmailAndPassword`, call `getIdToken()` before each request, attach token to `Authorization` header |
| Firebase Auth | Validate credentials, create users, issue and sign JWTs, manage refresh tokens |
| Firebase SDK (client) | Cache token, auto-refresh before expiry |
| API Gateway | Verify JWT on every request using Firebase Admin SDK, forward `X-User-ID` to microservices |
| Users microservice | Create user profile record on registration using `X-User-ID` as primary key |
| All other microservices | Trust `X-User-ID` header, implement no auth logic |

---

## Consequences

- The mobile app has a single base URL regardless of the number of microservices.
- Token validation at the gateway is a local cryptographic check — no per-request call to Firebase.
- Adding Google Sign-In in the future requires only enabling it in the Firebase console. The token format and the entire flow from step 3 onward remain identical.
- Microservices are fully decoupled from authentication concerns.
- Registration requires two sequential operations (Firebase + your backend). A rollback strategy is needed in case the second step fails to keep both stores consistent.

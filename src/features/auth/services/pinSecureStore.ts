import * as SecureStore from "expo-secure-store";

const KEYS = {
    PIN_HASH: "pin_hash",
    PIN_EMAIL: "pin_email",
    PIN_PASSWORD: "pin_password",
    FAILED_ATTEMPTS: "pin_failed_attempts",
    LOCKED_UNTIL: "pin_locked_until",
} as const;

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

// -------------------- Store --------------------

export async function restoreAttemptsAndLockStatus() {
    await SecureStore.deleteItemAsync(KEYS.FAILED_ATTEMPTS);
    await SecureStore.deleteItemAsync(KEYS.LOCKED_UNTIL);
}

export async function configPinCredentials(pinHash: string, email: string, password: string) {
    await SecureStore.setItemAsync(KEYS.PIN_EMAIL, email);
    await SecureStore.setItemAsync(KEYS.PIN_PASSWORD, password);
    await SecureStore.setItemAsync(KEYS.PIN_HASH, pinHash);
    await SecureStore.deleteItemAsync(KEYS.FAILED_ATTEMPTS);
    await SecureStore.deleteItemAsync(KEYS.LOCKED_UNTIL);
}

export async function removePinCredentials() {
    await SecureStore.deleteItemAsync(KEYS.PIN_EMAIL);
    await SecureStore.deleteItemAsync(KEYS.PIN_PASSWORD);
    await SecureStore.deleteItemAsync(KEYS.PIN_HASH);
    await SecureStore.deleteItemAsync(KEYS.FAILED_ATTEMPTS);
    await SecureStore.deleteItemAsync(KEYS.LOCKED_UNTIL);
}

export async function getPinLockStatus() {
    const lockedUntilStr = await SecureStore.getItemAsync(KEYS.LOCKED_UNTIL);
    if (!lockedUntilStr) return { locked: false, secondsRemaining: 0 };

    const lockedUntil = parseInt(lockedUntilStr, 10);
    const now = Date.now();

    if (now >= lockedUntil) {
        await SecureStore.deleteItemAsync(KEYS.FAILED_ATTEMPTS);
        await SecureStore.deleteItemAsync(KEYS.LOCKED_UNTIL);
        return { locked: false, secondsRemaining: 0 };
    }

    return {
        locked: true,
        secondsRemaining: Math.ceil((lockedUntil - now) / 1000),
    };
}

export async function checkLockStatus() {
    const lockStatus = await getPinLockStatus();
    if (lockStatus.locked) {
        throw new Error(
            `Blocked access. Try again in ${(lockStatus.secondsRemaining / 60).toFixed(0)} minutes.`
        );
    }
}

export async function getPin(): Promise<string | null> {
    const storedPinHash = await SecureStore.getItemAsync(KEYS.PIN_HASH);
    if (!storedPinHash) {
        throw new Error('No PIN configured on this device.');
    }
    return storedPinHash;
}

export async function updateFailedAttempts() {
    const failedAttemptsStr = await SecureStore.getItemAsync(KEYS.FAILED_ATTEMPTS);
    const failedAttempts = failedAttemptsStr ? parseInt(failedAttemptsStr, 10) : 0;
    const newFailedAttempts = failedAttempts + 1;
    await SecureStore.setItemAsync(KEYS.FAILED_ATTEMPTS, newFailedAttempts.toString());

    if (newFailedAttempts >= MAX_FAILED_ATTEMPTS) {
        const lockoutDuration = LOCK_DURATION_MS;
        const lockedUntil = Date.now() + lockoutDuration;
        await SecureStore.setItemAsync(KEYS.LOCKED_UNTIL, lockedUntil.toString());
        console.warn(`PIN locked due to too many failed attempts. Locked until ${new Date(lockedUntil).getMinutes()}`);
    } else {
        console.warn(`Incorrect PIN attempt ${newFailedAttempts}.`);
    }
}

export async function getCredentials(): Promise<{ email: string; password: string } | null> {
    const email = await SecureStore.getItemAsync(KEYS.PIN_EMAIL);
    const password = await SecureStore.getItemAsync(KEYS.PIN_PASSWORD);
    if (email && password) {
        return { email, password };
    }
    return null;
}

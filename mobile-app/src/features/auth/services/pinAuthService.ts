import * as Crypto from "expo-crypto";
import { User } from "firebase/auth";
import { reauthenticate, signIn } from "./common";
import { checkLockStatus, configPinCredentials, getCredentials, getPin, removePinCredentials, restoreAttemptsAndLockStatus, updateFailedAttempts } from "./pinSecureStore";
import { getFirebaseErrorMessage } from "../../../services/firebase";

export const loginWithPin = async (pin: string): Promise<void> => {
    if (pin.length < 6) {
        throw new Error('PIN must contain 6 digits.');
    }

    console.log('Attempting login with PIN:', pin);
    await checkLockStatus();

    const storedPinHash = await getPin();
    const inputPinHash = await hashPin(pin.slice(0, 6));

    if (inputPinHash !== storedPinHash) {
        await updateFailedAttempts();
        throw new Error('Incorrect PIN. Please try again.');
    }

    const credentials = await getCredentials();
    if (!credentials) {
        throw new Error('Stored credentials are incomplete. Please log in with email and password to set up your PIN again.');
    }

    const { email, password } = credentials;
    try {
        await signIn(email, password);
    } catch (error: any) {
        console.error('Error during sign-in with PIN credentials:', error);
        const localizedErrorMessage = getFirebaseErrorMessage(error, 'Failed to log in with PIN. If you\'ve recently changed your email address or password, you\'ll need to reset your PIN.');
        throw new Error(localizedErrorMessage);
    }

    await restoreAttemptsAndLockStatus();
    console.log('Logged in with PIN successfully.');
};

export const verifyPasswordForPinFlow = async (user: User, password: string): Promise<boolean> => {
    if (!user) {
        throw new Error('No active session.');
    }

    if (!password.trim()) {
        throw new Error('Password is required.');
    }

    await reauthenticate(user, password);
    console.log('Password verified for PIN flow.');
    return true;
};

async function hashPin(pin: string): Promise<string> {
    return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, pin);
}


export const savePin = async (pin: string, email: string, password: string): Promise<void> => {
    if (pin.length < 6) {
        throw new Error('PIN must contain 6 digits.');
    }
    console.log('Saving PIN:', pin);
    const pinHash = await hashPin(pin.slice(0, 6));

    await configPinCredentials(pinHash, email, password);
    console.log('PIN saved successfully.');
};

export const removePin = async (user: User): Promise<void> => {
    if (!user) {
        throw new Error('No active session.');
    }

    await removePinCredentials();
    console.log('PIN removed successfully.');
};


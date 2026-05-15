import { EmailAuthProvider, reauthenticateWithCredential, signInWithEmailAndPassword, User } from "firebase/auth";
import { auth } from "../../../services/firebase";

export async function reauthenticate(user: User, password: string): Promise<void> {
    if (!user.email) throw new Error('No email associated with this account.');
    const credential = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, credential);
};

export async function signIn(email: string, password: string): Promise<void> {
    try {
        await signInWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
        console.error('[Auth] Login error:', error);
        switch (error?.code) {
            case "auth/user-not-found":
            case "auth/wrong-password":
            case "auth/invalid-credential":
            case "auth/too-many-requests":
            case "auth/user-disabled":
                throw error;

            default:
                throw new Error("Something went wrong. Please try again later.");
        }
    }
}
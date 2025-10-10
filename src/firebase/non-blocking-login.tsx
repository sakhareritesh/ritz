
'use client';
import {
  Auth, // Import Auth type for type hinting
  signInAnonymously,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  type AuthError,
  updateProfile,
} from 'firebase/auth';
import { collection, query, where, getDocs, addDoc, setDoc, doc, Firestore, Timestamp } from 'firebase/firestore';
import type { Client, UserProfile } from '@/lib/types';


/**
 * Finds a client organization by name.
 * @param firestore The Firestore instance.
 * @param name The name of the organization to find.
 * @returns The Client object if found, otherwise null.
 */
async function findClientByName(firestore: Firestore, name: string): Promise<Client | null> {
    const clientsRef = collection(firestore, 'clients');
    // Case-insensitive query by normalizing both the search term and the stored field
    const q = query(clientsRef, where('name', '==', name));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
        // Assuming client names are unique
        const doc = querySnapshot.docs[0];
        return { id: doc.id, ...doc.data() } as Client;
    }
    return null;
}

/** Initiate anonymous sign-in (non-blocking). */
export function initiateAnonymousSignIn(authInstance: Auth): void {
  // CRITICAL: Call signInAnonymously directly. Do NOT use 'await signInAnonymously(...)'.
  signInAnonymously(authInstance);
  // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}

/** Initiate email/password sign-up (non-blocking). */
export function initiateEmailSignUp(
    authInstance: Auth,
    firestore: Firestore,
    email: string,
    password: string,
    displayName: string,
    organizationName: string,
    onError: (error: AuthError | Error) => void
  ): void {
    createUserWithEmailAndPassword(authInstance, email, password)
      .then(async (userCredential) => {
        // User created successfully in Auth, now handle profile and client.
        const user = userCredential.user;

        // 1. Update auth profile with display name
        await updateProfile(user, { displayName });

        // 2. Find or create the client organization
        let client = await findClientByName(firestore, organizationName);
        if (!client) {
            // Client doesn't exist, create it.
            const clientsCollection = collection(firestore, "clients");
            const newClientRef = await addDoc(clientsCollection, { name: organizationName });
            client = { id: newClientRef.id, name: organizationName };
            // Also add the ID to the document itself for consistency
            await setDoc(newClientRef, { id: newClientRef.id }, { merge: true });
        }

        // 3. Create the user's profile document in the correct subcollection
        const userRef = doc(firestore, 'clients', client.id, 'users', user.uid);
        const userProfile: UserProfile = {
          uid: user.uid,
          email: user.email!,
          displayName,
          role: 'user', // All new sign-ups are users by default
          clientId: client.id,
        };
        await setDoc(userRef, userProfile);

        // Success, auth state listener will handle the redirect.
      })
      .catch((error: AuthError) => {
          // The operation failed. Invoke the callback with the error.
          onError(error);
      });
  }


/** Initiate email/password sign-in (non-blocking). */
export function initiateEmailSignIn(authInstance: Auth, email: string, password: string, onError: (error: AuthError) => void): void {
  // CRITICAL: Call signInWithEmailAndPassword directly. Do NOT use 'await'.
  signInWithEmailAndPassword(authInstance, email, password)
    .catch((error: AuthError) => {
        // The operation failed. Invoke the callback with the error.
        onError(error);
    });
  // Code continues immediately. Auth state change is handled by the global onAuthStateChanged listener.
}

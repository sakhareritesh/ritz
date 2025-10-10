
'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc } from 'firebase/firestore'
import type { UserProfile } from '@/lib/types';

// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase() {
  if (!getApps().length) {
    // Initialize with the config from .env file
    const firebaseApp = initializeApp(firebaseConfig);
    return getSdks(firebaseApp);
  }

  // If already initialized, return the SDKs with the already initialized App
  return getSdks(getApp());
}

export function getSdks(firebaseApp: FirebaseApp) {
  const firestore = getFirestore(firebaseApp);
  
  // Set up a listener to create user profiles
  const auth = getAuth(firebaseApp);
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      const userRef = doc(firestore, 'users', user.uid);
      try {
        const userDoc = await getDoc(userRef);

        // Only create profile if it doesn't already exist
        if (!userDoc.exists()) {
          
          // Create user profile, assuming the 'personal-account' client exists.
          // The default client is now created proactively from the ClientList component.
          const profile: UserProfile = {
            uid: user.uid,
            email: user.email || 'anonymous',
            role: 'user', // Default role. Admins would be set manually in Firestore.
            clientId: 'personal-account',
          };
          await setDoc(userRef, profile, { merge: true });
        }
      } catch(e) {
          console.error("Failed to create or check user profile:", e);
      }
    }
  });

  return {
    firebaseApp,
    auth,
    firestore
  };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';

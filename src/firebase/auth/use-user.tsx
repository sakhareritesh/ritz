
'use client';
import { type User } from 'firebase/auth';
import { useEffect, useState } from 'react';

import { useAuth, useFirestore, useDoc } from '@/firebase';
import type { UserProfile } from '@/lib/types';
import { doc, getDocs, collection, getDoc } from 'firebase/firestore';

export function useUser() {
  const auth = useAuth();
  const firestore = useFirestore();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const userProfileRef =
    user && firestore ? doc(firestore, `users/${user.uid}`) : null;

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUser(user);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, [auth]);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(true);

  useEffect(() => {
    if (!user || !firestore) {
        setIsProfileLoading(false);
        setProfile(null);
        return;
    }

    setIsProfileLoading(true);

    // This is a bit of a workaround to find the user's profile
    // without knowing their client ID beforehand.
    const findUser = async () => {
        const clientsSnapshot = await getDocs(collection(firestore, 'clients'));
        let foundProfile: UserProfile | null = null;
        
        for (const clientDoc of clientsSnapshot.docs) {
            const userDocRef = doc(firestore, `clients/${clientDoc.id}/users/${user.uid}`);
            const userDocSnap = await getDoc(userDocRef);
            if (userDocSnap.exists()) {
                foundProfile = userDocSnap.data() as UserProfile;
                break; // Found the user, no need to search further
            }
        }
        setProfile(foundProfile);
        setIsProfileLoading(false);
    };

    findUser();

  }, [user, firestore]);
  

  return { user, profile, isLoading, isProfileLoading };
}

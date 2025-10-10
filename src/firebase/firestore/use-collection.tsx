
'use client';

import {
  onSnapshot,
  Query,
  DocumentData,
  collection,
  getDocs,
} from 'firebase/firestore';
import { useEffect, useState, useMemo } from 'react';
import { useFirestore } from '@/firebase';

export function useCollection<T>(query: Query<DocumentData> | null) {
  const [data, setData] = useState<T[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!query) {
      setData([]);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);

    const unsubscribe = onSnapshot(
      query,
      (querySnapshot) => {
        const docs: T[] = [];
        querySnapshot.forEach((doc) => {
          docs.push({ id: doc.id, ...doc.data() } as T);
        });
        setData(docs);
        setIsLoading(false);
      },
      (err) => {
        console.error('useCollection error:', err);
        setError(err);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [query]);

  return { data, isLoading, error };
}

// A special version of useMemo for expensive Firebase objects
export function useMemoFirebase<T>(factory: () => T, deps: any[]): T {
    // For now, it's a direct pass-through to useMemo.
    // We can add more complex equality checks if needed later.
    return useMemo(factory, deps);
}

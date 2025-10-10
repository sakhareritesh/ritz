
'use client';
    
import {
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  doc,
  CollectionReference,
  DocumentReference,
  SetOptions,
  Firestore,
  Timestamp,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import {FirestorePermissionError} from '@/firebase/errors';
import type { Trip, TripWithEmissions } from '@/lib/types';


/**
 * Initiates a setDoc operation for a document reference.
 * Does NOT await the write operation internally.
 */
export function setDocumentNonBlocking(docRef: DocumentReference, data: any, options: SetOptions) {
  setDoc(docRef, data, options).catch(error => {
    errorEmitter.emit(
      'permission-error',
      new FirestorePermissionError({
        path: docRef.path,
        operation: 'write', // or 'create'/'update' based on options
        requestResourceData: data,
      })
    )
  })
  // Execution continues immediately
}


/**
 * Initiates an addDoc operation for a collection reference.
 * It creates a document with a client-side generated ID, then saves it.
 * Does NOT await the write operation internally.
 * Returns the new document object with its ID.
 */
export function addDocumentNonBlocking<T extends { tripDate?: Date | Timestamp }>(colRef: CollectionReference, data: Omit<T, 'id'>): T & { id: string } {
  // 1. Create a reference to a new document with an auto-generated ID
  const newDocRef = doc(colRef);
  
  // 2. Create the full document object, including the new ID
  const newDoc = {
    ...data,
    id: newDocRef.id,
  } as T & { id: string };

  // 3. Prepare data for Firestore by ensuring tripDate is a Timestamp if it exists
  const firestoreData: any = { ...newDoc };
  if (data.tripDate && data.tripDate instanceof Date) {
    firestoreData.tripDate = Timestamp.fromDate(data.tripDate);
  }


  // 4. Initiate the write operation non-blockingly
  setDoc(newDocRef, firestoreData)
    .catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: newDocRef.path,
          operation: 'create',
          requestResourceData: firestoreData,
        })
      )
    });

  // 5. Return the new document object immediately for UI updates
  return newDoc;
}


/**
 * Initiates an updateDoc operation for a document reference.
 * Does NOT await the write operation internally.
 */
export function updateDocumentNonBlocking(docRef: DocumentReference, data: any) {
  updateDoc(docRef, data)
    .catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: docRef.path,
          operation: 'update',
          requestResourceData: data,
        })
      )
    });
}


/**
 * Initiates a deleteDoc operation for a document reference.
 * Does NOT await the write operation internally.
 */
export function deleteDocumentNonBlocking(docRef: DocumentReference) {
  deleteDoc(docRef)
    .catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete',
        })
      )
    });
}



'use server';

import { optimizeRoutesAndReduceEmissions, type OptimizeRoutesAndReduceEmissionsInput, type OptimizeRoutesAndReduceEmissionsOutput } from "@/ai/flows/optimize-routes-and-reduce-emissions";
import { format } from "date-fns";
import { initializeFirebase } from "@/firebase";
import { getAuth } from "firebase/auth";
import { doc, getDoc, setDoc, getDocs, collection, query, where, serverTimestamp } from "firebase/firestore";
import { type SignUpData } from "./types";
import { getFirestore } from "firebase/firestore";
import { createUserWithEmailAndPassword } from 'firebase/auth';

type ServerActionInput = Omit<OptimizeRoutesAndReduceEmissionsInput, 'tripDate'> & {
  tripDate: Date;
}

export async function getAISuggestions(input: ServerActionInput): Promise<OptimizeRoutesAndReduceEmissionsOutput> {
  try {
    const formattedInput = {
      ...input,
      tripDate: format(input.tripDate, "yyyy-MM-dd"),
    };
    const output = await optimizeRoutesAndReduceEmissions(formattedInput);
    return output;
  } catch (error) {
    console.error("Error getting AI suggestions:", error);
    // Return a structured error that the frontend can handle gracefully.
    return { suggestions: ["An error occurred while fetching AI suggestions. Please check the server logs and try again later."] };
  }
}

export async function signUpAndCreateProfile(values: SignUpData): Promise<{ error?: string }> {
    const { app } = initializeFirebase();
    const auth = getAuth(app);
    const db = getFirestore(app);

    try {
        // Check if client already exists
        const clientsRef = collection(db, "clients");
        const q = query(clientsRef, where("name", "==", values.organizationName));
        const querySnapshot = await getDocs(q);

        let clientId;
        let clientDoc;

        if (querySnapshot.empty) {
            // Client doesn't exist, create it.
            clientDoc = doc(collection(db, 'clients'));
            clientId = clientDoc.id;
            await setDoc(clientDoc, { name: values.organizationName, id: clientId, createdAt: serverTimestamp() });
        } else {
            // Client exists, get its ID.
            clientDoc = querySnapshot.docs[0];
            clientId = clientDoc.id;
        }

        // Create user in Firebase Auth
        const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
        const user = userCredential.user;

        // Create user profile in Firestore
        const userProfile = {
            uid: user.uid,
            email: user.email,
            displayName: values.displayName,
            clientId: clientId,
            role: "admin", // First user is admin
            createdAt: serverTimestamp(),
        };

        const userDocRef = doc(db, `clients/${clientId}/users/${user.uid}`);
        await setDoc(userDocRef, userProfile);
        
        return {};

    } catch (error: any) {
        console.error("Sign up server action error: ", error);
        // Let the client-side handle specific error codes
        return { error: error.message || "An unknown error occurred." };
    }
}

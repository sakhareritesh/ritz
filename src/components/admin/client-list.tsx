
"use client";

import { useCollection, useFirestore } from "@/firebase";
import { collection, query, orderBy, doc, getDoc, setDoc } from "firebase/firestore";
import { type Client } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, Edit } from "lucide-react";
import { ClientDialog } from "./client-dialog";
import { useEffect } from "react";

export function ClientList() {
  const firestore = useFirestore();
  const clientsQuery = query(collection(firestore, 'clients'), orderBy('name'));
  const { data: clients, isLoading } = useCollection<Client>(clientsQuery);

  // Proactively ensure the default "Personal Account" client exists.
  useEffect(() => {
    const ensurePersonalClientExists = async () => {
      const personalClientRef = doc(firestore, "clients", "personal-account");
      try {
        const clientDoc = await getDoc(personalClientRef);
        if (!clientDoc.exists()) {
          await setDoc(personalClientRef, { id: 'personal-account', name: 'Personal Account' });
        }
      } catch (error) {
        console.error("Error ensuring personal client exists:", error);
      }
    };
    ensurePersonalClientExists();
  }, [firestore]);


  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-8 w-48" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
            <CardTitle>Organizations</CardTitle>
            <CardDescription>A list of all client organizations in the system.</CardDescription>
        </div>
        <ClientDialog>
            <Button>
                <PlusCircle className="mr-2"/>
                New Client
            </Button>
        </ClientDialog>
      </CardHeader>
      <CardContent>
        <div className="divide-y divide-border">
          {clients && clients.map((client) => (
            <div key={client.id} className="flex items-center justify-between py-3">
              <span className="font-medium">{client.name}</span>
              <ClientDialog client={client}>
                <Button variant="outline" size="sm">
                  <Edit className="mr-2" />
                  Edit
                </Button>
              </ClientDialog>
            </div>
          ))}
           {(!clients || clients.length === 0) && (
             <div className="text-center text-muted-foreground py-8">
                No clients found.
             </div>
           )}
        </div>
      </CardContent>
    </Card>
  );
}

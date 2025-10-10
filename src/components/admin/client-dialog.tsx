
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clientSchema, type Client } from "@/lib/types";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { doc, setDoc, deleteDoc, collection, addDoc, updateDoc } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"


type ClientDialogProps = {
  client?: Client;
  children: React.ReactNode;
};

export function ClientDialog({ client, children }: ClientDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const formSchema = clientSchema.omit({ id: true });
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: client?.name || "",
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    try {
      if (client) {
        // Update existing client
        const clientRef = doc(firestore, "clients", client.id);
        await updateDoc(clientRef, values);
      } else {
        // Create new client
        const clientsCollection = collection(firestore, "clients");
        const newClientRef = await addDoc(clientsCollection, values);
        // Add the auto-generated ID to the document
        await updateDoc(newClientRef, { id: newClientRef.id });
      }

      toast({
        title: client ? "Client Updated" : "Client Created",
        description: `Client "${values.name}" has been successfully saved.`,
      });
      setIsOpen(false);
      form.reset();
    } catch (error) {
      console.error("Error saving client:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "An unexpected error occurred while saving the client.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const onDelete = async () => {
    if (!client) return;
    setIsSubmitting(true);
    try {
        const clientRef = doc(firestore, "clients", client.id);
        await deleteDoc(clientRef);
        toast({
            title: "Client Deleted",
            description: `Client "${client.name}" has been deleted.`,
        });
        setIsOpen(false);
    } catch (error) {
        console.error("Error deleting client:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not delete client. Make sure no users are associated with it.",
        });
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{client ? "Edit Client" : "Create New Client"}</DialogTitle>
          <DialogDescription>
            {client ? `Update the details for ${client.name}.` : "Add a new client organization to the system."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Client Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., GreenFleet Logistics" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
              {client && (
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button type="button" variant="destructive" disabled={isSubmitting}>
                            Delete
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the
                            client.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={onDelete}>Continue</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
              )}
               <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  "Save Client"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

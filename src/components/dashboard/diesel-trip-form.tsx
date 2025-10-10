
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type * as z from "zod";
import { format } from "date-fns";
import { collection, Timestamp } from "firebase/firestore";
import { useFirestore, useUser, addDocumentNonBlocking } from "@/firebase";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn, calculateEmissions } from "@/lib/utils";
import { CalendarIcon, Loader2, PlusCircle, Droplets } from "lucide-react";
import { dieselFormSchema, type Trip, type TripWithEmissions, type AISuggestions } from "@/lib/types";
import { getAISuggestions } from "@/lib/actions";
import { useToast } from "@/hooks/use-toast";
import { EV_ENERGY_CONSUMPTION } from "@/lib/constants";

type DieselTripFormProps = {
  onTripAdded: (suggestions: AISuggestions) => void;
  isSubmitting: boolean;
  setIsSubmitting: (isSubmitting: boolean) => void;
  isProfileLoading: boolean;
};

export function DieselTripForm({ onTripAdded, isSubmitting, setIsSubmitting, isProfileLoading }: DieselTripFormProps) {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user, profile } = useUser();

  const form = useForm<z.infer<typeof dieselFormSchema>>({
    resolver: zodResolver(dieselFormSchema),
    defaultValues: {
      routeName: "",
      tripDate: new Date(),
      distanceDriven: "",
    },
  });

  async function onSubmit(values: z.infer<typeof dieselFormSchema>) {
    // The button's disabled state (isSubmitting || isProfileLoading)
    // is the gatekeeper. By the time this function is called, profile is loaded.
    if (!user || !profile) {
      // This is a safeguard for an unexpected state, but shouldn't be hit
      // in the normal user flow.
      console.error("Form submitted without user or profile.");
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not submit form. User not fully authenticated.",
      });
      return;
    }
    setIsSubmitting(true);

    const distanceNum = parseFloat(values.distanceDriven as any);
    if (isNaN(distanceNum) || distanceNum <= 0) {
      form.setError("distanceDriven", { message: "Distance must be a positive number."});
      setIsSubmitting(false);
      return;
    }

    // Prepare trip data
    const tripData: Omit<TripWithEmissions, 'id'> = {
      ...values,
      distanceDriven: distanceNum,
      vehicleType: 'Diesel',
      emissions: calculateEmissions(distanceNum, 'Diesel'),
      comparisonEmissions: calculateEmissions(
        distanceNum,
        'EV',
        EV_ENERGY_CONSUMPTION
      ),
      userId: user.uid,
      clientId: profile.clientId,
      tripDate: values.tripDate, // Keep as JS Date for now
    };
    
    // 1. Save trip to Firestore non-blockingly and get the full trip object with ID
    const tripsColRef = collection(firestore, `trips`);
    addDocumentNonBlocking<Omit<TripWithEmissions, 'id'>>(tripsColRef, tripData);


    // 2. Show immediate feedback
    toast({
      title: "Diesel Trip Added",
      description: "Your trip is saved. Analyzing for suggestions...",
    });
    form.reset({ routeName: '', tripDate: new Date(), distanceDriven: "" });

    // 3. Fetch AI suggestions in the background
    try {
        const aiInput = {
            vehicleType: 'Diesel' as const,
            distanceDriven: distanceNum,
            routeName: values.routeName,
            tripDate: values.tripDate,
        };
        const aiSuggestions = await getAISuggestions(aiInput);
        onTripAdded(aiSuggestions); // Update suggestions UI
    } catch (error) {
        console.error("AI suggestion error:", error);
        // Optionally update UI to show that suggestions failed
        onTripAdded({ suggestions: ["Could not fetch AI suggestions at this time."] });
    } finally {
        setIsSubmitting(false); // UI is now interactive again
    }
  }

  return (
    <Card className="w-full shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Log a New Diesel Trip</CardTitle>
        <CardDescription>
          Enter trip details to analyze the carbon footprint of your diesel vehicle.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="distanceDriven"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Distance Driven (km)</FormLabel>
                   <div className="relative">
                    <Droplets className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <FormControl>
                      <Input type="number" className="pl-8" placeholder="e.g., 150" {...field} value={field.value ?? ''} onChange={e => field.onChange(e.target.value === '' ? '' : e.target.value)} />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="routeName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Route Name or Location</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., East-Side Route" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="tripDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Trip Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date > new Date() || date < new Date("1900-01-01")
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isSubmitting || isProfileLoading}>
              {isSubmitting || isProfileLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isProfileLoading ? 'Loading Profile...' : 'Analyzing...'}
                </>
              ) : (
                 <>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add & Analyze Trip
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}

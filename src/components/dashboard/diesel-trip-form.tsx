
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type * as z from "zod";
import { format } from "date-fns";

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
import { useUser } from "@/firebase";
import { addDoc, collection, serverTimestamp, Timestamp } from "firebase/firestore";
import { useFirestore } from "@/firebase";

type DieselTripFormProps = {
  onTripAdded: (newTrip: TripWithEmissions, suggestions: AISuggestions) => void;
  isSubmitting: boolean;
  setIsSubmitting: (isSubmitting: boolean) => void;
};

export function DieselTripForm({ onTripAdded, isSubmitting, setIsSubmitting }: DieselTripFormProps) {
  const { toast } = useToast();
  const { user, profile } = useUser();
  const firestore = useFirestore();

  const form = useForm<z.infer<typeof dieselFormSchema>>({
    resolver: zodResolver(dieselFormSchema),
    defaultValues: {
      routeName: "",
      tripDate: new Date(),
      distanceDriven: "",
    },
  });

  async function onSubmit(values: z.infer<typeof dieselFormSchema>) {
    if (!user || !profile) {
      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: "Your profile is still loading. Please wait a moment.",
      });
      return;
    }

    setIsSubmitting(true);
    const optimisticCreatedAt = new Date();

    const distanceNum = parseFloat(values.distanceDriven as any);
    const emissions = calculateEmissions(distanceNum, 'Diesel');
    const comparisonEmissions = calculateEmissions(distanceNum, 'EV', EV_ENERGY_CONSUMPTION);
    const totalCO2Savings = comparisonEmissions - emissions;
    
    // Prepare trip data for db
    const tripDataForDb = {
      userId: user.uid,
      clientId: profile.clientId,
      vehicleType: 'Diesel' as const,
      tripDate: values.tripDate,
      routeName: values.routeName,
      distanceDriven: distanceNum,
      totalCO2Savings,
    };
    
    const newTripForUI: TripWithEmissions = {
      ...tripDataForDb,
      createdAt: optimisticCreatedAt, // Use JS date for optimistic
      id: `temp-${optimisticCreatedAt.getTime()}`,
      emissions,
      comparisonEmissions,
      tripDate: new Date(values.tripDate),
    };
    
    const aiInput = {
        vehicleType: 'Diesel' as const,
        distanceDriven: distanceNum,
        routeName: values.routeName,
        tripDate: values.tripDate,
    };
    
    // Fetch AI suggestions in parallel
    const aiSuggestionsPromise = getAISuggestions(aiInput);

    onTripAdded(newTripForUI, { suggestions: [] }); // Show card immediately

    toast({
      title: "Diesel Trip Added",
      description: "Your trip is saved. Analyzing for suggestions...",
    });
    form.reset({ routeName: '', tripDate: new Date(), distanceDriven: "" });

    try {
        if (!firestore) throw new Error("Firestore is not available");
        
        const dbPayload = { ...tripDataForDb, createdAt: serverTimestamp() };

        const [aiSuggestions, docRef] = await Promise.all([
          aiSuggestionsPromise,
          addDoc(collection(firestore, 'clients', profile.clientId, 'users', user.uid, 'trips'), dbPayload)
        ]);

        // When the doc is created, Firestore's serverTimestamp is evaluated. We need to
        // pass a JS Date to the onTripAdded callback that matches the optimistic one
        // so we can find and replace it.
        const finalTrip: TripWithEmissions = { ...newTripForUI, id: docRef.id, createdAt: optimisticCreatedAt };
        onTripAdded(finalTrip, aiSuggestions);

    } catch (error: any) {
        console.error("Submission error:", error);
        toast({
          variant: "destructive",
          title: "Submission Failed",
          description: error.message || "Could not save trip to the database.",
        });
        onTripAdded(newTripForUI, { suggestions: ["Could not fetch AI suggestions at this time."] });
    } finally {
        setIsSubmitting(false);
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
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing...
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

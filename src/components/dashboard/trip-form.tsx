
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type * as z from "zod";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn, calculateEmissions } from "@/lib/utils";
import { CalendarIcon, Loader2, PlusCircle, Zap } from "lucide-react";
import { evFormSchema, type AISuggestions, type TripWithEmissions } from "@/lib/types";
import { getAISuggestions } from "@/lib/actions";
import { useToast } from "@/hooks/use-toast";
import { evScooterModels, evVanModels, getAllEVModels } from "@/lib/ev-models";
import { useUser } from "@/firebase";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useFirestore } from "@/firebase";


type TripFormProps = {
  onTripAdded: (newTrip: TripWithEmissions, suggestions: AISuggestions) => void;
  isSubmitting: boolean;
  setIsSubmitting: (isSubmitting: boolean) => void;
};

export function TripForm({ onTripAdded, isSubmitting, setIsSubmitting }: TripFormProps) {
  const { toast } = useToast();
  const allEVModels = getAllEVModels();
  const { user, profile } = useUser();
  const firestore = useFirestore();

  const form = useForm<z.infer<typeof evFormSchema>>({
    resolver: zodResolver(evFormSchema),
    defaultValues: {
      routeName: "",
      tripDate: new Date(),
      distanceDriven: "",
      evModel: "",
      energyConsumption: undefined,
      batteryUsed: "",
    },
  });
  
  const selectedEvModelId = form.watch("evModel");

  const updateFormOnModelChange = (modelId: string) => {
    form.setValue('evModel', modelId);
    const model = allEVModels.find(m => m.id === modelId);
    const distanceNum = parseFloat(form.getValues('distanceDriven') as any);
    
    if (model) {
      form.setValue('energyConsumption', model.energyConsumption);
      if (distanceNum > 0) {
        const estimatedBatteryUsed = (distanceNum * model.energyConsumption) / 100;
        form.setValue('batteryUsed', parseFloat(estimatedBatteryUsed.toFixed(2)));
      } else {
        form.setValue('batteryUsed', "");
      }
    } else {
        form.setValue('energyConsumption', undefined);
        form.setValue('batteryUsed', "");
    }
  }

  const handleScooterChange = (value: string) => {
    if (value) {
      const isVanSelected = evVanModels.some(m => m.id === form.getValues('evModel'));
      if(isVanSelected) {
          form.setValue('evModel', '');
      }
      updateFormOnModelChange(value);
    }
  }

  const handleVanChange = (value: string) => {
    if (value) {
       const isScooterSelected = evScooterModels.some(m => m.id === form.getValues('evModel'));
       if(isScooterSelected) {
           form.setValue('evModel', '');
       }
       updateFormOnModelChange(value);
    }
  }


  const handleDistanceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const distanceStr = e.target.value;
    form.setValue('distanceDriven', distanceStr); // Keep as string for the input
    
    const distanceNum = parseFloat(distanceStr);
    const consumptionNum = form.getValues('energyConsumption');

    if (distanceNum > 0 && consumptionNum && consumptionNum > 0) {
      const estimatedBatteryUsed = (distanceNum * consumptionNum) / 100;
      form.setValue('batteryUsed', parseFloat(estimatedBatteryUsed.toFixed(2)));
    } else {
      form.setValue('batteryUsed', "");
    }
  };


  async function onSubmit(values: z.infer<typeof evFormSchema>) {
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
    const batteryUsedNum = parseFloat(values.batteryUsed as any);
    const emissions = calculateEmissions(distanceNum, 'EV', values.energyConsumption);
    const comparisonEmissions = calculateEmissions(distanceNum, 'Diesel');
    const totalCO2Savings = comparisonEmissions - emissions;

    const tripDataForDb = {
      userId: user.uid,
      clientId: profile.clientId,
      vehicleType: 'EV' as const,
      tripDate: values.tripDate,
      routeName: values.routeName,
      distanceDriven: distanceNum,
      evModel: values.evModel,
      energyConsumption: values.energyConsumption,
      batteryUsed: batteryUsedNum,
      totalCO2Savings: totalCO2Savings,
    };

    const newTripForUI: TripWithEmissions = {
      ...tripDataForDb,
      createdAt: optimisticCreatedAt, // Use JS date for optimistic
      id: `temp-${optimisticCreatedAt.getTime()}`,
      emissions,
      comparisonEmissions,
      tripDate: new Date(values.tripDate),
    };

    // Optimistically update UI first
    const aiInput = {
        vehicleType: 'EV' as const,
        distanceDriven: distanceNum,
        routeName: values.routeName,
        tripDate: values.tripDate,
        batteryUsed: values.batteryUsed as number,
      };

    // Fetch AI suggestions in parallel
    const aiSuggestionsPromise = getAISuggestions(aiInput);
    
    onTripAdded(newTripForUI, { suggestions: [] }); // Show card immediately

    toast({
      title: "EV Trip Added",
      description: "Your trip is saved. Analyzing for suggestions...",
    });
    
    form.reset({
      routeName: "",
      tripDate: new Date(),
      distanceDriven: "",
      evModel: "",
      energyConsumption: undefined,
      batteryUsed: "",
    });
    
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
        title: "Submission failed",
        description: error.message || "Could not save trip to the database.",
      });
       onTripAdded(newTripForUI, { suggestions: ["Could not fetch AI suggestions at this time."] });
    } finally {
      setIsSubmitting(false);
    }
  }

  const isVanSelected = evVanModels.some(m => m.id === selectedEvModelId);
  const isScooterSelected = evScooterModels.some(m => m.id === selectedEvModelId);


  return (
    <Card className="w-full shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Log a New EV Trip</CardTitle>
        <CardDescription>
          Enter the details of a delivery trip to analyze its carbon footprint.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <FormField
                control={form.control}
                name="evModel"
                render={({ field }) => (
                    <>
                    <FormItem>
                        <FormLabel>EV Scooter Model</FormLabel>
                        <Select
                            onValueChange={handleScooterChange}
                            value={isScooterSelected ? field.value : ""}
                        >
                            <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select an EV scooter model" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {evScooterModels.map((model) => (
                                <SelectItem key={model.id} value={model.id}>
                                    {model.name}
                                </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </FormItem>

                    <div className="flex items-center my-4">
                        <div className="flex-grow border-t border-muted-foreground"></div>
                        <span className="flex-shrink mx-2 text-muted-foreground text-sm">OR</span>
                        <div className="flex-grow border-t border-muted-foreground"></div>
                    </div>

                    <FormItem>
                        <FormLabel>EV Van Model</FormLabel>
                        <Select
                            onValueChange={handleVanChange}
                            value={isVanSelected ? field.value : ""}
                        >
                            <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select an EV van model" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {evVanModels.map((model) => (
                                <SelectItem key={model.id} value={model.id}>
                                    {model.name}
                                </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </FormItem>
                    <FormMessage />
                    </>
                )}
                />
            <FormField
              control={form.control}
              name="distanceDriven"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Distance Driven (km)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 50" {...field} value={field.value ?? ''} onChange={handleDistanceChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="energyConsumption"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Energy Consumption (kWh/100km)</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.1" {...field} value={field.value ?? ""} onChange={e => field.onChange(e.target.value === '' ? '' : e.target.valueAsNumber)} />
                  </FormControl>
                   <FormDescription>
                      Default for model, can be edited for this trip.
                    </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="batteryUsed"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Battery Used (kWh)</FormLabel>
                   <div className="relative">
                    <Zap className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <FormControl>
                      <Input type="number" className="pl-8" placeholder="e.g., 1.5" {...field} value={field.value ?? ''} onChange={e => field.onChange(e.target.value === '' ? '' : e.target.value)} />
                    </FormControl>
                  </div>
                   <FormDescription>
                    Estimated from distance and consumption, can be edited.
                  </FormDescription>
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
                    <Input placeholder="e.g., Downtown Loop" {...field} />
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
                        selected={field.value instanceof Date ? field.value : new Date()}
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

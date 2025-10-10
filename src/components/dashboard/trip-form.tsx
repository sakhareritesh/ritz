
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


type TripFormProps = {
  onTripAdded: (suggestions: AISuggestions) => void;
  isSubmitting: boolean;
  setIsSubmitting: (isSubmitting: boolean) => void;
  isProfileLoading: boolean;
};

export function TripForm({ onTripAdded, isSubmitting, setIsSubmitting, isProfileLoading }: TripFormProps) {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user, profile } = useUser();
  const allEVModels = getAllEVModels();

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
    // The button's disabled state (isSubmitting || isProfileLoading)
    // is the gatekeeper. By the time this function is called, profile is loaded.
    if (!user || !profile) {
      // This is a safeguard for an unexpected state, but shouldn't be hit
      // in the normal user flow.
      console.error("Form submitted without user or profile.");
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not submit form. User not fully authenticated.',
      });
      return;
    }
    
    setIsSubmitting(true);

    const distanceNum = parseFloat(values.distanceDriven as any);
    const batteryUsedNum = parseFloat(values.batteryUsed as any);

    if (isNaN(distanceNum) || distanceNum <= 0) {
      form.setError("distanceDriven", { message: "Distance must be a positive number."});
      setIsSubmitting(false);
      return;
    }
     if (isNaN(batteryUsedNum) || batteryUsedNum <= 0) {
      form.setError("batteryUsed", { message: "Battery usage must be a positive number."});
      setIsSubmitting(false);
      return;
    }


    // Prepare trip data
    const tripData: Omit<TripWithEmissions, 'id' | 'emissions' | 'comparisonEmissions'> = {
      userId: user.uid,
      clientId: profile.clientId,
      vehicleType: 'EV',
      tripDate: values.tripDate, // Keep as JS Date for now
      routeName: values.routeName,
      distanceDriven: distanceNum,
      evModel: values.evModel,
      energyConsumption: values.energyConsumption,
      batteryUsed: batteryUsedNum,
    };

    const tripDataWithEmissions = {
        ...tripData,
        emissions: calculateEmissions(distanceNum, 'EV', values.energyConsumption),
        comparisonEmissions: calculateEmissions(distanceNum, 'Diesel'),
    }


    // 1. Save trip to Firestore non-blockingly
    const tripsColRef = collection(firestore, `trips`);
    addDocumentNonBlocking<Omit<TripWithEmissions, 'id'>>(tripsColRef, tripDataWithEmissions);

    // 2. Show immediate feedback and reset form
    toast({
      title: "EV Trip Added",
      description: "Your scooter trip is saved. Analyzing for suggestions...",
    });
    form.reset({
      routeName: "",
      tripDate: new Date(),
      distanceDriven: "",
      evModel: "",
      energyConsumption: undefined,
      batteryUsed: "",
    });
    
    // 3. Fetch AI suggestions in the background
    try {
      const aiInput = {
        vehicleType: 'EV' as const,
        distanceDriven: distanceNum,
        routeName: values.routeName,
        tripDate: values.tripDate,
        batteryUsed: values.batteryUsed as number,
      };
      const aiSuggestions = await getAISuggestions(aiInput);
      onTripAdded(aiSuggestions);
    } catch (error) {
      console.error("AI suggestion error:", error);
      onTripAdded({ suggestions: ["Could not fetch AI suggestions at this time."] });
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

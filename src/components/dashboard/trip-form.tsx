"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type * as z from "zod";
import { format } from "date-fns";
import { useEffect } from "react";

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
import { formSchema, type Trip, type TripWithEmissions, type AISuggestions } from "@/lib/types";
import { getAISuggestions } from "@/lib/actions";
import { useToast } from "@/hooks/use-toast";
import { evModels, type EVModel } from "@/lib/ev-models";


type TripFormProps = {
  onTripAdded: (trip: TripWithEmissions, suggestions: AISuggestions) => void;
  isSubmitting: boolean;
  setIsSubmitting: (isSubmitting: boolean) => void;
};

export function TripForm({ onTripAdded, isSubmitting, setIsSubmitting }: TripFormProps) {
  const { toast } = useToast();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      routeName: "",
      tripDate: new Date(),
      vehicleType: "EV",
      distanceDriven: 0,
      evModel: evModels[0].id,
      energyConsumption: evModels[0].energyConsumption,
      batteryUsed: 0,
    },
  });

  const vehicleType = form.watch("vehicleType");
  const selectedEvModelId = form.watch("evModel");
  const distanceDriven = form.watch("distanceDriven");
  const energyConsumption = form.watch("energyConsumption");

  useEffect(() => {
    if (vehicleType === 'EV' && selectedEvModelId) {
      const model = evModels.find(m => m.id === selectedEvModelId);
      if (model) {
        form.setValue('energyConsumption', model.energyConsumption);
      }
    }
  }, [selectedEvModelId, vehicleType, form]);

  useEffect(() => {
    if (vehicleType === 'EV' && distanceDriven > 0 && energyConsumption > 0) {
      const estimatedBatteryUsed = (distanceDriven * energyConsumption) / 100;
      form.setValue('batteryUsed', parseFloat(estimatedBatteryUsed.toFixed(2)));
    }
  }, [distanceDriven, energyConsumption, vehicleType, form]);


  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    try {
      const aiInput = {
        vehicleType: values.vehicleType,
        distanceDriven: values.distanceDriven,
        routeName: values.routeName,
        tripDate: values.tripDate,
        batteryUsed: values.vehicleType === 'EV' ? values.batteryUsed : undefined,
      };

      const aiSuggestions = await getAISuggestions(aiInput);

      const newTrip: Trip = {
        ...values,
        id: `trip_${Date.now()}`,
      };
      
      const emissions = calculateEmissions(newTrip.distanceDriven, newTrip.vehicleType, newTrip.energyConsumption);
      const comparisonEmissions = calculateEmissions(
        newTrip.distanceDriven,
        newTrip.vehicleType === 'EV' ? 'Diesel' : 'EV'
      );

      const tripWithEmissions: TripWithEmissions = {
        ...newTrip,
        emissions,
        comparisonEmissions,
      };

      onTripAdded(tripWithEmissions, aiSuggestions);
      toast({
        title: "Trip Added Successfully",
        description: "Your trip has been analyzed and added to the dashboard.",
      });
      form.reset();
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Submission Error",
        description: "Could not process your trip. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="w-full shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Log a New Trip</CardTitle>
        <CardDescription>
          Enter the details of a delivery trip to analyze its carbon footprint.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="vehicleType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vehicle Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a vehicle type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="EV">Electric Vehicle</SelectItem>
                      <SelectItem value="Diesel">Diesel Vehicle</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {vehicleType === 'EV' && (
               <FormField
                control={form.control}
                name="evModel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>EV Model</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select an EV model" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {evModels.map((model) => (
                          <SelectItem key={model.id} value={model.id}>
                            {model.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="distanceDriven"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Distance Driven (km)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 150" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {vehicleType === "EV" && (
              <>
                <FormField
                  control={form.control}
                  name="energyConsumption"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Energy Consumption (kWh/100km)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.1" {...field} />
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
                          <Input type="number" className="pl-8" placeholder="e.g., 30" {...field} />
                        </FormControl>
                      </div>
                       <FormDescription>
                        Estimated from distance and consumption, can be edited.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}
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

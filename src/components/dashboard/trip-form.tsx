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
import { cn } from "@/lib/utils";
import { CalendarIcon, Loader2, PlusCircle } from "lucide-react";
import { formSchema, vehicleTypes, type Trip, type TripWithEmissions, type AISuggestions, VehicleType } from "@/lib/types";
import { getAISuggestions } from "@/lib/actions";
import { calculateEmissions } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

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
      batteryUsed: 0,
    },
  });

  const vehicleType = form.watch("vehicleType");

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    try {
      const aiSuggestions = await getAISuggestions({
        ...values,
        batteryUsed: values.vehicleType === 'EV' ? values.batteryUsed : undefined,
      });

      const newTrip: Trip = {
        ...values,
        id: `trip_${Date.now()}`,
      };
      
      const emissions = calculateEmissions(newTrip.distanceDriven, newTrip.vehicleType);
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
      form.reset({
        routeName: "",
        tripDate: new Date(),
        vehicleType: "EV",
        distanceDriven: 0,
        batteryUsed: 0,
      });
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
                      {vehicleTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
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
              <FormField
                control={form.control}
                name="batteryUsed"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Battery Used (kWh)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 30" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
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

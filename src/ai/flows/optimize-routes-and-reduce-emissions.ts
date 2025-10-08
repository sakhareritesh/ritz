'use server';

/**
 * @fileOverview An AI agent that provides suggestions to optimize delivery routes and reduce carbon emissions.
 *
 * - optimizeRoutesAndReduceEmissions - A function that handles the route optimization process.
 * - OptimizeRoutesAndReduceEmissionsInput - The input type for the optimizeRoutesAndReduceEmissions function.
 * - OptimizeRoutesAndReduceEmissionsOutput - The return type for the optimizeRoutesAndReduceEmissions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const OptimizeRoutesAndReduceEmissionsInputSchema = z.object({
  vehicleType: z.enum(['EV', 'Diesel']).describe('The type of vehicle used for delivery (EV or Diesel).'),
  distanceDriven: z.number().describe('The distance driven in kilometers.'),
  batteryUsed: z.number().optional().describe('The battery used in kWh (if EV).'),
  routeName: z.string().describe('The name or location of the delivery route.'),
  tripDate: z.string().describe('The date of the delivery trip.'),
});
export type OptimizeRoutesAndReduceEmissionsInput = z.infer<typeof OptimizeRoutesAndReduceEmissionsInputSchema>;

const OptimizeRoutesAndReduceEmissionsOutputSchema = z.object({
  suggestions: z.array(z.string()).describe('AI-powered suggestions to optimize delivery routes and reduce carbon emissions.'),
});
export type OptimizeRoutesAndReduceEmissionsOutput = z.infer<typeof OptimizeRoutesAndReduceEmissionsOutputSchema>;

export async function optimizeRoutesAndReduceEmissions(input: OptimizeRoutesAndReduceEmissionsInput): Promise<OptimizeRoutesAndReduceEmissionsOutput> {
  return optimizeRoutesAndReduceEmissionsFlow(input);
}

const weatherTool = ai.defineTool({
    name: 'getWeatherConditions',
    description: 'Retrieves current weather conditions for a given location.',
    inputSchema: z.object({
      location: z.string().describe('The location to get weather conditions for.'),
      date: z.string().describe('The date for which to retrieve weather conditions.'),
    }),
    outputSchema: z.string(),
  },
  async (input) => {
    // Placeholder implementation for fetching weather conditions
    return `Simulated weather conditions for ${input.location} on ${input.date}: Sunny, 25°C`;
  }
);

const trafficTool = ai.defineTool({
    name: 'getTrafficConditions',
    description: 'Retrieves current traffic conditions for a given route.',
    inputSchema: z.object({
      route: z.string().describe('The route to get traffic conditions for.'),
      date: z.string().describe('The date for which to retrieve traffic conditions.'),
    }),
    outputSchema: z.string(),
  },
  async (input) => {
    // Placeholder implementation for fetching traffic conditions
    return `Simulated traffic conditions for ${input.route} on ${input.date}: Moderate traffic.`;
  }
);

const prompt = ai.definePrompt({
  name: 'optimizeRoutesAndReduceEmissionsPrompt',
  input: {schema: OptimizeRoutesAndReduceEmissionsInputSchema},
  output: {schema: OptimizeRoutesAndReduceEmissionsOutputSchema},
  tools: [weatherTool, trafficTool],
  prompt: `You are an AI assistant for delivery business managers, providing suggestions to optimize delivery routes and reduce carbon emissions.

  Consider the following information about a delivery trip:
  - Vehicle Type: {{{vehicleType}}}
  - Distance Driven: {{{distanceDriven}}} km
  - Battery Used (if EV): {{{batteryUsed}}} kWh
  - Route Name: {{{routeName}}}
  - Trip Date: {{{tripDate}}}

  Based on this data, provide actionable suggestions to reduce emissions or optimize routes, taking into account weather conditions and traffic. Use the available tools to get weather and traffic information before making any rerouting suggestions.

  Format your suggestions as a list.
  `,
});

const optimizeRoutesAndReduceEmissionsFlow = ai.defineFlow(
  {
    name: 'optimizeRoutesAndReduceEmissionsFlow',
    inputSchema: OptimizeRoutesAndReduceEmissionsInputSchema,
    outputSchema: OptimizeRoutesAndReduceEmissionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

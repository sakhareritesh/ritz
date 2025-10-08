# **App Name**: EcoTrack Analyzer

## Core Features:

- Manual Data Entry: Allow users to manually enter vehicle type (EV or Diesel), distance driven, battery used (if EV), route name, and trip date.
- Data Storage: Store user-entered data in a MongoDB Atlas database for tracking and analysis.
- Emission Calculation: Automatically calculate carbon emissions based on the vehicle type, distance driven, and other relevant factors (Grid Emission Factor, Diesel emission factor)
- Comparative Analysis: Compare emissions and energy consumption between EV and diesel vehicles to highlight the benefits of EV usage.
- Sustainability Suggestions: Provide AI-powered suggestions to reduce emissions or optimize routes based on trip data; the LLM should use a tool to check weather conditions and expected traffic before making any rerouting suggestions.
- Savings Visualization: Display carbon emission savings and distance travelled over different periods.
- Report Generation: Generate a report summarizing the trips of EV vs Diesel and its overall savings

## Style Guidelines:

- Primary color: Saturated teal (#008080) evokes cleanliness and ecological awareness.
- Background color: Light cyan (#E0FFFF) gives an airy, open feel.
- Accent color: Lime green (#32CD32) for CTAs and highlights the sustainability aspect.
- Headline font: 'Space Grotesk' (sans-serif) for a modern, tech-focused feel. Body font: 'Inter' (sans-serif) for readability.
- Use clear, consistent icons for vehicle types, data points, and suggestions. Icons related to nature and sustainability can be incorporated.
- Dashboard layout with clear sections for data input, tracking, analysis, and suggestions.
- Subtle transitions and animations to visualize data changes and provide feedback on user actions.
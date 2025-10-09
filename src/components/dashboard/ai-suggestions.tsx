
"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Lightbulb, CheckCircle2 } from "lucide-react";

type AiSuggestionsProps = {
  suggestions: string[] | null;
  isLoading: boolean;
};

export function AiSuggestions({ suggestions, isLoading }: AiSuggestionsProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-7 w-56" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-5/6" />
          <Skeleton className="h-5 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!suggestions) {
    return (
      <Card className="flex flex-col items-center justify-center text-center p-8 border-dashed bg-secondary/30">
         <Lightbulb className="w-12 h-12 text-muted-foreground mb-4" />
        <CardHeader className="p-0">
          <CardTitle className="font-headline text-2xl">AI Suggestions</CardTitle>
        </CardHeader>
        <CardContent className="p-0 mt-2">
          <p className="text-muted-foreground">
            Optimization tips from our AI will appear here after you analyze a trip.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline text-2xl flex items-center gap-2">
          <Lightbulb className="w-6 h-6 text-primary" />
          AI-Powered Suggestions
        </CardTitle>
        <CardDescription>
          Recommendations to optimize your route and reduce emissions.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {suggestions.map((suggestion, index) => (
            <li key={index} className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 mt-0.5 flex-shrink-0 text-primary" />
              <span>{suggestion}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

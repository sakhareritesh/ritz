# welyft Application Infrastructure

This document provides a comprehensive overview of the technical infrastructure, architecture, and key components of the welyft application. Its purpose is to serve as a reference for developers to understand how the system is built and how its different parts interact.

## 1. Technology Stack

The application is built on a modern, serverless-first technology stack chosen for performance, scalability, and an excellent developer experience.

-   **Framework**: [Next.js 15](https://nextjs.org/) (using the App Router)
-   **Language**: [TypeScript](https://www.typescriptlang.org/)
-   **UI Library**: [React](https://react.dev/)
-   **Styling**: [Tailwind CSS](https://tailwindcss.com/) with [shadcn/ui](https://ui.shadcn.com/) for pre-built, accessible components.
-   **Backend-as-a-Service (BaaS)**: [Google Firebase](https://firebase.google.com/)
    -   **Authentication**: Firebase Authentication for user sign-up and sign-in (Email/Password).
    -   **Database**: Firestore for storing user profiles, client organizations, and trip data.
-   **Generative AI**: [Google Genkit](https://firebase.google.com/docs/genkit) for integrating generative AI features, such as providing route optimization suggestions.

## 2. Project Structure

The project follows a standard Next.js App Router structure with logical separation of concerns.

```
/
├── public/                 # Static assets (images, logos)
├── src/
│   ├── app/                # Application routes (e.g., /, /login, /diesel)
│   ├── components/         # Reusable React components (UI, Auth, Dashboard)
│   ├── firebase/           # Firebase configuration, hooks, and providers
│   ├── hooks/              # Custom React hooks (e.g., use-toast)
│   ├── lib/                # Utility functions, constants, type definitions, and server actions
│   └── ai/                 # Genkit configuration and AI flows
├── docs/
│   └── backend.json        # Schema definition for Firestore data structures
└── INFRASTRUCTURE.md       # This document
```

## 3. Frontend Architecture

The frontend leverages the latest Next.js features for an optimized user experience.

-   **App Router**: Page-based routing is handled by the directories within `src/app`.
-   **Server and Client Components**: The application uses a mix of React Server Components (RSCs) for performance and Client Components (`"use client"`) for interactivity. Pages and data-display components are primarily Server Components, while forms and interactive elements are Client Components.
-   **Styling**: The UI is styled using Tailwind CSS for utility-first styling. `shadcn/ui` provides a set of unstyled, accessible components that are customized in `src/app/globals.css` and `tailwind.config.ts`.
-   **State Management**: Local component state is managed with React's `useState` and `useMemo` hooks. For shared state, React Context is used (e.g., `FirebaseProvider`).

## 4. Backend & Database (Firebase)

Firebase provides the backend infrastructure for the application.

### Firestore Database

-   **Data Model**: The database structure is defined in `docs/backend.json`. This file acts as the source of truth for our data schema. The structure is nested to represent the real-world relationships between entities:
    -   `clients/{clientId}`: Stores organization information.
    -   `clients/{clientId}/users/{userId}`: Stores user profiles, nested under the client they belong to.
    -   `clients/{clientId}/users/{userId}/trips/{tripId}`: Stores individual trip data, nested under the user who created it.
-   **Data Access**: Firestore data is accessed on the client-side using custom hooks like `useCollection` and `useDoc` found in `src/firebase/firestore/`. These hooks use Firebase's real-time capabilities to keep the UI in sync with the database.

### Firebase Authentication

-   **Providers**: The app uses Email & Password authentication.
-   **Auth Flow**:
    1.  A user signs up via the `SignUpForm`.
    2.  The `signUpAndCreateProfile` server action in `src/lib/actions.ts` creates the user in Firebase Auth and creates their profile document in Firestore under the correct client organization.
    3.  A user signs in via the `SignInForm`, which uses Firebase's `signInWithEmailAndPassword` method.
-   **Session Management**: Firebase's client-side SDK automatically handles session persistence. The `AuthGuard` component (`src/components/auth-guard.tsx`) protects routes and redirects unauthenticated users to the `/login` page.

## 5. Generative AI (Genkit)

The application uses Genkit to provide AI-powered insights.

-   **Flows**: AI logic is encapsulated in "flows," which are defined in `src/ai/flows/`. For example, `optimize-routes-and-reduce-emissions.ts` defines a flow that takes trip data and returns optimization suggestions.
-   **Server Actions**: The frontend calls these AI flows through Next.js Server Actions (e.g., `getAISuggestions` in `src/lib/actions.ts`), which keeps API keys and complex logic on the server.

## 6. Key Libraries & Utilities

-   **`zod`**: Used for schema validation on forms and data types (`src/lib/types.ts`).
-   **`react-hook-form`**: Manages form state, validation, and submission for all user input forms.
-   **`recharts`**: Powers the data visualization charts in the dashboard.
-   **`jspdf` & `html2canvas`**: Used together to generate PDF reports from HTML content on the Analyzer page.
-   **`date-fns`**: For reliable date formatting and manipulation across the application.
-   **`xlsx`**: For parsing and creating Excel spreadsheet files for the bulk upload/download feature.

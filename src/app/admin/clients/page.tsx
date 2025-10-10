
"use client";

import { AuthGuard } from "@/components/auth-guard";
import { Header } from "@/components/dashboard/header";
import { ClientList } from "@/components/admin/client-list";
import { AppFooter } from "@/components/footer";
import { useCollection } from "@/firebase";
import { collection } from "firebase/firestore";
import { useFirestore } from "@/firebase";

function AdminClientsPage() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 p-4 md:p-8">
                <h1 className="text-3xl font-bold font-headline mb-6">Client Management</h1>
                <ClientList />
            </main>
            {/* The footer does not need trip data on this page */}
            <AppFooter trips={[]} />
        </div>
    );
}

export default function AdminClients() {
    return (
        <AuthGuard adminOnly={true}>
            <AdminClientsPage />
        </AuthGuard>
    )
}

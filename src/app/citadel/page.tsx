"use client";

import { Header } from "@/components/header";
import { PactWidget } from "@/components/pacts-widget";

export default function CitadelPage() {
    return (
        <div className="min-h-screen bg-black text-white font-sans selection:bg-white/20 flex flex-col relative">
            <div className="pointer-events-none fixed inset-x-0 top-0 h-[380px] bg-[radial-gradient(ellipse_75%_55%_at_50%_-15%,rgba(255,255,255,0.05),transparent)] z-0" />
            <Header />

            <main className="relative z-10 flex-1 p-4 md:p-8 pt-6 md:pt-28 max-w-5xl mx-auto w-full pb-28 md:pb-12">
                <PactWidget />
            </main>
        </div>
    );
}

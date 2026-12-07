"use client";

import { Header } from "@/components/header";
import { StatsCard } from "@/components/stats-card";
import { FilterBar } from "@/components/filter-bar";
import { TaskViews } from "@/components/task-views";
import { WeeklyProgress } from "@/components/weekly-progress";
import { HydrationWidget } from "@/components/hydration-widget";
import { VowWidget } from "@/components/vow-widget";
import { LongTermReminders } from "@/components/long-term-reminders";

import { getQuoteOfTheDay, getSimpleQuoteOfTheDay } from "@/lib/quotes";
import { HomeModals } from "@/components/home-modals";
import { useUserData } from "@/context/user-data-context";

export default function Home() {
  const { hasAchievementToday, isLoaded, currentStreak } = useUserData();
  const quote = getQuoteOfTheDay();
  const simpleQuote = getSimpleQuoteOfTheDay();
  
  const showPhilosophical = isLoaded && hasAchievementToday;
  const activeQuote = showPhilosophical ? quote : simpleQuote;
  const dateBadge = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).toUpperCase();

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Subtle Top Obsidian Atmospheric Vignette */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_75%_55%_at_50%_-15%,rgba(255,255,255,0.055),transparent)] z-0" />

      <Header />
      <main className="relative z-10 flex-1 p-4 md:p-8 pt-24 md:pt-28 max-w-6xl mx-auto w-full space-y-6 md:space-y-8 pb-28 md:pb-12">
        <LongTermReminders />

        <div className="text-center py-4 md:py-7 max-w-3xl mx-auto relative group">
          <div className="mb-5 flex justify-center">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full aether-pill text-[10px] font-mono tracking-[0.2em] uppercase text-zinc-400">
              <span className="text-accent">✦</span>
              <span>N° {String(currentStreak).padStart(2, '0')}</span>
              <span className="text-white/20">·</span>
              <span>{dateBadge}</span>
            </span>
          </div>

          <blockquote className="relative z-10">
            <p className="font-editorial italic text-2xl sm:text-3xl md:text-4xl text-white/95 leading-[1.25] tracking-tight animate-[fadeInUp_0.9s_ease-out] px-2">
              &ldquo;{activeQuote.text}&rdquo;
            </p>
            <footer className="mt-5 flex items-center justify-center gap-3 opacity-0 animate-[fadeInUp_0.9s_ease-out_0.35s_forwards] px-4">
              <div className="h-px w-8 bg-white/15" />
              <cite className="not-italic text-[10px] md:text-[11px] uppercase tracking-[0.22em] text-zinc-400 font-medium">
                {activeQuote.author}{activeQuote.source && <span className="text-accent/85"> · {activeQuote.source}</span>}
              </cite>
              <div className="h-px w-8 bg-white/15" />
            </footer>
          </blockquote>
        </div>

        <div className="space-y-4 md:space-y-6">
          <StatsCard />
          <FilterBar />
          <TaskViews />
        </div>

        <div className="pt-4 md:pt-6 space-y-6">
          <VowWidget />
          <HydrationWidget />
          <WeeklyProgress />
        </div>
      </main>

      <HomeModals />
    </div>
  );
}

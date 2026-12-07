"use client";

import { useUserData } from "@/context/user-data-context";
import { useEffect, useState } from "react";
import { Clock, ArrowRight } from "lucide-react";
import Link from "next/link";

export function LongTermReminders() {
    const { pacts } = useUserData();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [reminders, setReminders] = useState<any[]>([]);

    useEffect(() => {
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const newReminders: any[] = [];

        Object.entries(pacts).forEach(([dateStr, dayPacts]) => {
            if (dateStr <= todayStr) return;

            dayPacts.forEach(pact => {
                if (!pact.createdAt) return;

                const targetDate = new Date(dateStr);
                const createdDate = new Date(pact.createdAt);

                const totalDuration = targetDate.getTime() - createdDate.getTime();
                const totalDays = totalDuration / (1000 * 60 * 60 * 24);

                if (totalDays <= 4) return;

                const elapsed = today.getTime() - createdDate.getTime();
                const progress = elapsed / totalDuration;
                const daysRemaining = (targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);

                let reminderType = null;
                let message = "";

                if (progress >= 0.20 && progress <= 0.30) {
                    reminderType = "early";
                    message = "A gentle nudge. You set this a while ago.";
                } else if (progress >= 0.45 && progress <= 0.55) {
                    reminderType = "halfway";
                    message = "Halfway to the deadline. Precise.";
                } else if (progress >= 0.70 && progress <= 0.80) {
                    reminderType = "late";
                    message = "The horizon is approaching.";
                } else if (daysRemaining <= 1.5 && daysRemaining > 0.5) {
                    reminderType = "tomorrow";
                    message = "Tomorrow is the day.";
                }

                if (reminderType) {
                    newReminders.push({
                        ...pact,
                        date: dateStr,
                        daysRemaining: Math.ceil(daysRemaining),
                        progress,
                        reminderType,
                        message
                    });
                }
            });
        });

        // eslint-disable-next-line react-hooks/set-state-in-effect
        setReminders(newReminders);
    }, [pacts]);

    if (reminders.length === 0) return null;

    return (
        <div className="space-y-4 animate-[fadeIn_0.5s_ease-out]">
            {reminders.map((r, i) => (
                <div key={`${r.id}-${i}`} className="aether-card border-l-2 border-l-blue-500 p-4 md:p-5 rounded-[24px] relative overflow-hidden group animate-in fade-in slide-in-from-top-4 duration-500" style={{ animationDelay: `${i * 100}ms` }}>
                    <div className="flex items-start gap-4 relative z-10">
                        <div className="w-9 h-9 rounded-full aether-pill border-blue-500/30 flex items-center justify-center shrink-0">
                            <Clock className="w-4 h-4 text-blue-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                                <h4 className="aether-label text-blue-300/80">
                                    {r.reminderType === 'tomorrow' ? 'Prepare Yourself' : 'Horizon Reminder'}
                                </h4>
                                <span className="text-[10px] text-blue-400/70 font-mono uppercase tracking-widest">
                                    {r.daysRemaining}d left
                                </span>
                            </div>
                            <p className="text-white font-medium text-base md:text-lg leading-tight mb-1">
                                {r.text}
                            </p>
                            <p className="font-editorial italic text-sm text-zinc-400">
                                &ldquo;{r.message}&rdquo;
                            </p>

                            {/* Progress Bar */}
                            <div className="mt-3 h-1 w-full bg-white/[0.06] rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-blue-500"
                                    style={{ width: `${Math.min(r.progress * 100, 100)}%` }}
                                />
                            </div>
                        </div>

                        <div className="self-center">
                            <Link href={`/citadel?date=${r.date}`} className="w-9 h-9 rounded-full aether-pill flex items-center justify-center text-zinc-400 hover:text-white transition-colors">
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

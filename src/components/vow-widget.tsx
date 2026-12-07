"use client";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { useUserData, Vow } from "@/context/user-data-context";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { Shield, CheckCircle, XCircle, AlertTriangle, Repeat } from "lucide-react";

export function VowWidget() {
    const { vows, completeVowDaily, extendVow } = useUserData();

    // Filter active vows - Show vows created within the last 7 days
    const activeVows = vows.filter(v => {
        if (v.status !== 'active') return false;
        if (!v.startDate) return false;
        const startDate = new Date(v.startDate);
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        return startDate >= sevenDaysAgo;
    });

    if (activeVows.length === 0) return null;

    const today = new Date().toISOString().split('T')[0];

    return (
        <div className="aether-card rounded-[28px] p-5 md:p-7 space-y-4 relative overflow-hidden group">
            <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/25 to-transparent pointer-events-none" />

            <div className="flex items-center justify-between relative z-10 pb-3 border-b border-white/[0.07]">
                <div>
                    <span className="aether-label text-indigo-400/75 block mb-1">Active Oaths</span>
                    <h3 className="text-2xl md:text-3xl font-editorial text-white flex items-center gap-2 leading-none">
                        <Shield className="w-4 h-4 text-indigo-400" />
                        The Watch
                    </h3>
                </div>
            </div>

            <div className="divide-y divide-white/[0.07] relative z-10">
                {activeVows.map(vow => {
                    const isCompletedToday = vow.lastCompletedDate === today;

                    return (
                        <div key={vow.id} className="py-3 flex items-center justify-between group/vow hover:bg-white/[0.02] transition-colors px-1">
                            <div className="flex-1 min-w-0 mr-4">
                                <p className={`text-sm font-medium truncate transition-colors ${isCompletedToday ? "text-zinc-500 line-through" : "text-zinc-100"}`}>
                                    {vow.text}
                                </p>
                                <div className="flex items-center gap-2.5 mt-1">
                                    <div className="text-[10px] uppercase tracking-[0.16em] text-zinc-500 font-semibold">
                                        Streak <span className="text-indigo-400 font-mono">{vow.currentStreak}d</span>
                                    </div>
                                    {isCompletedToday && (
                                        <span className="text-[10px] uppercase tracking-[0.16em] text-green-400 flex items-center gap-1 font-semibold">
                                            <CheckCircle className="w-3 h-3" /> Done
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => extendVow(vow.id)}
                                    className="w-8 h-8 rounded-full aether-pill flex items-center justify-center text-zinc-400 hover:text-white transition-all opacity-0 group-hover/vow:opacity-100"
                                    title="Extend for 7 days"
                                >
                                    <Repeat className="w-3.5 h-3.5" />
                                </button>

                                <button
                                    onClick={() => !isCompletedToday && completeVowDaily(vow.id)}
                                    disabled={isCompletedToday}
                                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${isCompletedToday
                                        ? "bg-green-500/15 border border-green-500/30 text-green-400 cursor-default"
                                        : "aether-pill border-indigo-400/30 text-indigo-300 hover:bg-indigo-500 hover:text-white"
                                        }`}
                                >
                                    {isCompletedToday ? <CheckCircle className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {activeVows.length === 0 && (
                <div className="text-center py-4 text-zinc-500 text-sm">
                    No active vows. Your watch has ended... for now.
                </div>
            )}
        </div>
    );
}

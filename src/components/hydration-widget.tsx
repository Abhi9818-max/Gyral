"use client";

import { useState, useEffect } from 'react';
import { Droplet, Plus, Minus, Waves, CupSoda, Milk, Wine } from 'lucide-react';
import { useToday } from '@/hooks/use-today';
import { useUserData } from '@/context/user-data-context';

export function HydrationWidget() {
    const { tasks, records, addTask, addRecord } = useUserData();
    const todayStr = useToday();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [waterTask, setWaterTask] = useState<any>(null);
    const [amount, setAmount] = useState(500);
    const [todaysTotal, setTodaysTotal] = useState(0);
    const [isAnimating, setIsAnimating] = useState(false);

    // Find the water task
    useEffect(() => {
        const task = tasks.find(t =>
            t.name.toLowerCase().includes('water') ||
            t.name.toLowerCase().includes('hydration') ||
            t.name.toLowerCase().includes('drink')
        );
        setWaterTask(task);
    }, [tasks]);

    // Calculate today's total
    useEffect(() => {
        if (!waterTask) return;

        const todaysRecords = records[todayStr] || [];
        const taskRecords = todaysRecords.filter(r => r.taskId === waterTask.id);

        const total = taskRecords.reduce((sum, r) => sum + (r.value || 0), 0);
        setTodaysTotal(total);
    }, [waterTask, records]);

    const handleCreateTask = () => {
        addTask("Hydration", "#3b82f6", {
            unit: "ml",
            phases: [
                { name: "Hydrated", threshold: 1500, intensity: 1 },
                { name: "Well Hydrated", threshold: 2000, intensity: 2 },
                { name: "Super Hydrated", threshold: 2500, intensity: 3 },
                { name: "Peak Performance", threshold: 3000, intensity: 4 }
            ],
            noMercy: true
        });
    };

    const handleDrink = (value: number) => {
        if (!waterTask) return;

        setIsAnimating(true);
        addRecord(todayStr, waterTask.id, null, value);
        setTimeout(() => setIsAnimating(false), 1000);
    };

    if (!waterTask) {
        return (
            <div className="aether-card border-blue-500/20 rounded-[28px] p-6 md:p-8 flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-12 h-12 rounded-full aether-pill border-blue-500/30 flex items-center justify-center">
                    <Droplet className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                    <span className="aether-label text-blue-400/70 block mb-1">Protocol</span>
                    <h3 className="text-2xl font-editorial text-white">Track Hydration</h3>
                    <p className="text-xs text-zinc-400 mt-1">Initialize a dedicated task to log daily water intake.</p>
                </div>
                <button
                    onClick={handleCreateTask}
                    className="px-5 py-2.5 rounded-full aether-pill border-blue-500/40 text-blue-200 hover:text-white text-[11px] font-semibold uppercase tracking-[0.18em] transition-all"
                >
                    Initialize Water Protocol
                </button>
            </div>
        );
    }

    // Visuals
    const target = 3000;
    const percentage = Math.min((todaysTotal / target) * 100, 100);

    return (
        <div className="relative overflow-hidden aether-card border-blue-500/20 rounded-[28px] p-5 md:p-7 group">
            <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/30 to-transparent pointer-events-none" />

            {/* Background Liquid Effect */}
            <div
                className="absolute bottom-0 left-0 right-0 bg-blue-500/[0.08] transition-all duration-1000 ease-in-out"
                style={{ height: `${percentage}%` }}
            >
                <div className="absolute top-0 left-0 right-0 h-px bg-blue-400/35" />
            </div>

            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">

                {/* Status Section */}
                <div className="flex-1 flex items-center gap-4">
                    <div className="relative w-18 h-18 flex-shrink-0">
                        {/* Precision Tick-Mark Circular Progress Dial */}
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 72 72">
                            {Array.from({ length: 24 }).map((_, i) => {
                                const angle = (i / 24) * 2 * Math.PI;
                                const x1 = 36 + Math.cos(angle) * 32;
                                const y1 = 36 + Math.sin(angle) * 32;
                                const x2 = 36 + Math.cos(angle) * 35;
                                const y2 = 36 + Math.sin(angle) * 35;
                                return (
                                    <line
                                        key={i}
                                        x1={x1}
                                        y1={y1}
                                        x2={x2}
                                        y2={y2}
                                        stroke="rgba(96,165,250,0.22)"
                                        strokeWidth={i % 6 === 0 ? "1.5" : "0.8"}
                                    />
                                );
                            })}
                            <circle cx="36" cy="36" r="27" className="stroke-blue-950/60 fill-none" strokeWidth="4" />
                            <circle
                                cx="36" cy="36" r="27"
                                className="stroke-blue-500 fill-none transition-all duration-1000"
                                strokeWidth="4"
                                strokeDasharray="169.6"
                                strokeDashoffset={169.6 - (169.6 * percentage) / 100}
                                strokeLinecap="round"
                            />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <Droplet className={`w-5 h-5 text-blue-400 ${isAnimating ? 'animate-bounce' : ''}`} />
                        </div>
                    </div>

                    <div>
                        <p className="aether-label text-blue-400/75 flex items-center gap-1.5 mb-1">
                            <Waves className="w-3 h-3" />
                            <span>Hydration Level</span>
                        </p>
                        <div className="flex items-baseline gap-2">
                            <h3 className="text-3xl font-light text-white tracking-tight tabular-nums">{todaysTotal}</h3>
                            <span className="text-xs font-mono text-blue-300/80">/ {target}ml</span>
                        </div>
                    </div>
                </div>

                {/* Controls - Revised UX */}
                <div className="flex flex-col gap-3 w-full md:w-auto items-stretch md:items-end">

                    {/* Quick Presets */}
                    <div className="grid grid-cols-3 sm:flex gap-2 w-full sm:w-auto">
                        <button
                            onClick={() => handleDrink(2000)}
                            className="aether-pill border-blue-500/20 hover:border-blue-400/40 rounded-full px-3 sm:px-3.5 py-2 flex items-center justify-center gap-1.5 group/btn"
                            title="Bottle (2L)"
                        >
                            <CupSoda className="w-3.5 h-3.5 text-blue-400 group-hover/btn:text-blue-300" />
                            <span className="text-[10px] font-mono font-bold text-blue-200 tracking-wider">2L</span>
                        </button>
                        <button
                            onClick={() => handleDrink(3000)}
                            className="aether-pill border-blue-500/20 hover:border-blue-400/40 rounded-full px-3 sm:px-3.5 py-2 flex items-center justify-center gap-1.5 group/btn"
                            title="Jug (3L)"
                        >
                            <Milk className="w-3.5 h-3.5 text-blue-400 group-hover/btn:text-blue-300" />
                            <span className="text-[10px] font-mono font-bold text-blue-200 tracking-wider">3L</span>
                        </button>
                        <button
                            onClick={() => handleDrink(3500)}
                            className="aether-pill border-blue-500/20 hover:border-blue-400/40 rounded-full px-3 sm:px-3.5 py-2 flex items-center justify-center gap-1.5 group/btn"
                            title="Daily Goal (3.5L)"
                        >
                            <Wine className="w-3.5 h-3.5 text-blue-400 group-hover/btn:text-blue-300" />
                            <span className="text-[10px] font-mono font-bold text-blue-200 tracking-wider">3.5L</span>
                        </button>
                    </div>

                    {/* Manual Custom Amount */}
                    <div className="flex items-center justify-between sm:justify-start gap-1.5 aether-switch-track p-1 rounded-full w-full sm:w-auto">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <button
                                onClick={() => setAmount(Math.max(100, amount - 100))}
                                className="w-8 h-8 rounded-full bg-white/[0.04] hover:bg-blue-500/20 text-blue-400 flex items-center justify-center transition-colors shrink-0"
                            >
                                <Minus className="w-3 h-3" />
                            </button>
                            <input
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(parseInt(e.target.value) || 0)}
                                className="w-12 sm:w-14 min-w-0 bg-transparent text-center font-mono font-semibold text-white text-xs focus:outline-none"
                            />
                            <span className="text-[10px] font-mono text-blue-400/60 -ml-2 mr-1">ML</span>
                            <button
                                onClick={() => setAmount(Math.min(5000, amount + 100))}
                                className="w-8 h-8 rounded-full bg-white/[0.04] hover:bg-blue-500/20 text-blue-400 flex items-center justify-center transition-colors shrink-0"
                            >
                                <Plus className="w-3 h-3" />
                            </button>
                        </div>

                        <button
                            onClick={() => handleDrink(amount)}
                            className="h-8 px-3 sm:px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-full shadow-lg shadow-blue-600/20 transition-all active:scale-95 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] shrink-0"
                        >
                            Add
                        </button>
                    </div>
                </div>
            </div>

            {/* Bubbles Animation Effect when drinking */}
            {isAnimating && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div
                            key={i}
                            className="absolute bottom-0 bg-blue-400/30 rounded-full animate-[bubble_1s_ease-out_forwards]"
                            style={{
                                // eslint-disable-next-line react-hooks/purity
                                left: `${20 + Math.random() * 60}%`,
                                // eslint-disable-next-line react-hooks/purity
                                width: `${4 + Math.random() * 8}px`,
                                // eslint-disable-next-line react-hooks/purity
                                height: `${4 + Math.random() * 8}px`,
                                // eslint-disable-next-line react-hooks/purity
                                animationDelay: `${Math.random() * 0.5}s`
                            }}
                        />
                    ))}
                </div>
            )}

            <style jsx>{`
                @keyframes bubble {
                    0% { transform: translateY(0) scale(1); opacity: 0; }
                    50% { opacity: 1; }
                    100% { transform: translateY(-100px) scale(1.5); opacity: 0; }
                }
            `}</style>
        </div>
    );
}

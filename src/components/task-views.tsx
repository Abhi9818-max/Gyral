"use client";

import { useState, useEffect } from "react";
import { Heatmap } from "./heatmap";
import { ChecklistWidget } from "./checklist-widget";
import { LayoutGrid, ListChecks } from "lucide-react";

export function TaskViews() {
    const [viewMode, setViewMode] = useState<'standard' | 'checklist'>('standard');
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
        const saved = localStorage.getItem('gyral_home_view_mode');
        if (saved === 'checklist') {
            setViewMode('checklist');
        }
    }, []);

    const toggleView = (mode: 'standard' | 'checklist') => {
        setViewMode(mode);
        localStorage.setItem('gyral_home_view_mode', mode);
    };

    if (!isMounted) return null;

    return (
        <div className="space-y-4">
            <div className="flex justify-end mb-2">
                <div className="aether-switch-track rounded-full p-1 flex gap-1">
                    <button
                        onClick={() => toggleView('standard')}
                        className={`px-3.5 py-1.5 rounded-full flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] transition-all ${
                            viewMode === 'standard'
                                ? 'aether-switch-thumb text-white'
                                : 'text-zinc-500 hover:text-zinc-200'
                        }`}
                    >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Overview</span>
                    </button>
                    <button
                        onClick={() => toggleView('checklist')}
                        className={`px-3.5 py-1.5 rounded-full flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] transition-all ${
                            viewMode === 'checklist'
                                ? 'aether-switch-thumb text-accent border-accent/40'
                                : 'text-zinc-500 hover:text-zinc-200'
                        }`}
                    >
                        <ListChecks className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Checklist</span>
                    </button>
                </div>
            </div>

            <div className="transition-all duration-500">
                {viewMode === 'standard' ? (
                    <Heatmap />
                ) : (
                    <div className="space-y-6">
                        <ChecklistWidget />
                        <Heatmap />
                    </div>
                )}
            </div>
        </div>
    );
}

"use client";

import { useMemo } from 'react';
import { TrendingUp, Activity } from 'lucide-react';
import { useUserData } from '@/context/user-data-context';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export function StatsCard() {
    const { records, activeFilterTaskId, getTaskAnalytics, showStatsCard, tasks } = useUserData();

    if (!showStatsCard) return null;

    // Get analytics if filter is on
    const analytics = activeFilterTaskId && getTaskAnalytics ? getTaskAnalytics(activeFilterTaskId) : null;
    const activeTask = activeFilterTaskId ? tasks.find(t => t.id === activeFilterTaskId) : null;

    // Calculate chart data for last 30 days
    const { chartData, totalLast30Days } = useMemo(() => {
        const data = [];
        const today = new Date();
        let totalCount = 0;

        for (let i = 29; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            // Format strictly as YYYY-MM-DD
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            const dateStr = `${yyyy}-${mm}-${dd}`;
            
            const dayRecords = records[dateStr] || [];
            
            let count = 0;
            let intensitySum = 0;
            
            if (activeFilterTaskId) {
                const filtered = dayRecords.filter(r => r.taskId === activeFilterTaskId);
                count = filtered.length;
                intensitySum = filtered.reduce((sum, r) => sum + (r.intensity || 1), 0);
            } else {
                count = dayRecords.length;
                intensitySum = dayRecords.reduce((sum, r) => sum + (r.intensity || 1), 0);
            }

            totalCount += count;

            data.push({
                date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                count,
                intensity: intensitySum
            });
        }
        return { chartData: data, totalLast30Days: totalCount };
    }, [records, activeFilterTaskId]);

    // Custom Tooltip for Recharts
    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-zinc-900/90 border border-white/10 p-3 rounded-lg shadow-xl backdrop-blur-md">
                    <p className="text-white font-medium mb-1">{label}</p>
                    {payload.map((entry: any, index: number) => (
                        <p key={index} className="text-xs flex items-center gap-2" style={{ color: entry.color }}>
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></span>
                            {entry.name}: <span className="font-bold">{entry.value}</span>
                        </p>
                    ))}
                </div>
            );
        }
        return null;
    };

    return (
        <div className="aether-card rounded-[28px] p-5 md:p-6 w-full max-w-sm md:max-w-md mx-auto transition-all duration-500 relative overflow-hidden group">
            {/* Subtle top hairline glow */}
            <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

            <div className="flex justify-between items-start mb-4 relative z-10">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="aether-label text-zinc-400">30-Day Activity</span>
                        <Activity className="w-3.5 h-3.5 text-zinc-400 group-hover:text-white transition-colors duration-300" />
                    </div>
                    <div className="text-3xl md:text-4xl font-light tracking-tight text-white mt-2 relative z-10 flex items-baseline gap-2.5 tabular-nums">
                        {totalLast30Days}
                        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
                            {activeTask ? `reps` : `total actions`}
                        </span>
                    </div>
                </div>
                <div className="w-9 h-9 rounded-full aether-pill flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-white/80" />
                </div>
            </div>
            
            {/* Recharts Area Chart */}
            <div className="h-36 w-full mt-3 mb-3 relative z-10">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={activeTask?.color || "#818cf8"} stopOpacity={0.55}/>
                                <stop offset="95%" stopColor={activeTask?.color || "#818cf8"} stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.15)', strokeWidth: 1 }} />
                        <Area 
                            type="monotone" 
                            dataKey="count" 
                            name={activeTask ? activeTask.name : "Actions"}
                            stroke={activeTask?.color || "#818cf8"} 
                            strokeWidth={2}
                            fillOpacity={1} 
                            fill="url(#colorCount)" 
                            animationDuration={1200}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-zinc-500 relative z-10">
                <span>{activeFilterTaskId ? activeTask?.name : 'Combined Matrix'}</span>
                <span className="font-mono text-zinc-400">30D</span>
            </div>

            {/* Trajectory Simulation Warning */}
            {analytics && analytics.trajectory && analytics.driftStatus !== 'stable' && (
                <div className="mt-4 pt-3 border-t border-white/[0.08] animate-[fadeIn_0.5s_ease-out]">
                    <div className="flex items-center gap-2 mb-1">
                        <div className={`w-1.5 h-1.5 rounded-full ${analytics.driftStatus === 'collapsing' ? 'bg-red-500 animate-pulse' : 'bg-amber-500'}`} />
                        <span className={`text-[10px] font-bold uppercase tracking-[0.18em] ${analytics.driftStatus === 'collapsing' ? 'text-red-400' : 'text-amber-400'}`}>
                            {analytics.driftStatus === 'collapsing' ? 'Critical Drift' : 'Pattern Alert'}
                        </span>
                    </div>
                    <p className="font-editorial italic text-base text-white/85">
                        &ldquo;{analytics.trajectory}&rdquo;
                    </p>
                </div>
            )}
        </div>
    );
}

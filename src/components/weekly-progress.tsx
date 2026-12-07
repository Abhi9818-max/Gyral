"use client";

import { useState, useMemo } from 'react';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { TrendingUp, Settings } from 'lucide-react';
import { useUserData } from '@/context/user-data-context';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { startOfWeek, endOfWeek, eachDayOfInterval, format, subDays, isSameDay, startOfMonth, endOfMonth } from 'date-fns';

type ViewPeriod = 'Day' | 'Week' | 'Month';

export function WeeklyProgress() {
    const { records, tasks, activeFilterTaskId } = useUserData();
    const [viewPeriod, setViewPeriod] = useState<ViewPeriod>('Week');

    // Get the active task color or default green
    const activeTask = activeFilterTaskId ? tasks.find(t => t.id === activeFilterTaskId) : null;
    const primaryColor = activeTask ? activeTask.color : '#22c55e'; // Default Green

    // --- Data Processing Logic ---
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { chartPoints, labels, totalCompleted, totalValue, maxValue } = useMemo(() => {
        const anchorDate = new Date(2026, 0, 22); // Jan 22, 2026

        let dateRange: Date[] = [];
        let dateFormat = 'EEE';

        if (viewPeriod === 'Day') {
            const start = subDays(anchorDate, 6);
            dateRange = eachDayOfInterval({ start, end: anchorDate });
            dateFormat = 'dd';
        } else if (viewPeriod === 'Week') {
            const start = subDays(anchorDate, 6);
            dateRange = eachDayOfInterval({ start, end: anchorDate });
            dateFormat = 'EEE';
        } else if (viewPeriod === 'Month') {
            const start = subDays(anchorDate, 29);
            dateRange = eachDayOfInterval({ start, end: anchorDate });
            dateFormat = 'dd';
        }

        let totalVal = 0;
        let completedCount = 0;

        const points = dateRange.map((date) => {
            const dateStr = format(date, 'yyyy-MM-dd');
            const dayRecords = records[dateStr] || [];

            const relevantRecords = activeFilterTaskId
                ? dayRecords.filter(r => r.taskId === activeFilterTaskId)
                : dayRecords;

            let value = 0;
            if (relevantRecords.length > 0) {
                completedCount++;
                if (activeTask?.metricConfig) {
                    value = relevantRecords.reduce((sum, r) => sum + (r.value || 0), 0);
                } else {
                    value = relevantRecords.reduce((sum, r) => sum + (r.intensity || 1), 0);
                }
            }

            totalVal += value;
            return { date, value, label: format(date, dateFormat) };
        });

        const dynamicMax = activeTask?.metricConfig
            ? Math.max(...points.map(p => p.value)) * 1.1
            : 5;

        const effectiveMax = Math.max(dynamicMax, 1);

        return {
            chartPoints: points,
            labels: points.map(p => p.label),
            totalCompleted: completedCount,
            totalValue: totalVal,
            maxValue: effectiveMax
        };
    }, [records, activeFilterTaskId, viewPeriod, activeTask]);

    // Calculate SVG path
    const width = 400;
    const height = 180;
    const paddingX = 20;
    const paddingY = 20;
    const graphWidth = width - paddingX * 2;
    const graphHeight = height - paddingY * 2;
    const max = maxValue;

    const svgPoints = chartPoints.map((p, index) => {
        const x = paddingX + (index / (chartPoints.length - 1)) * graphWidth;
        const normalizedY = max === 0 ? 0 : (p.value / max);
        const y = paddingY + graphHeight - (normalizedY * graphHeight);
        return { x, y, value: p.value };
    });

    const linePath = svgPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const areaPath = `${linePath} L ${svgPoints[svgPoints.length - 1].x} ${height - paddingY} L ${paddingX} ${height - paddingY} Z`;

    const labelStep = viewPeriod === 'Month' ? 5 : 1;

    return (
        <div className="aether-card rounded-[28px] p-5 md:p-7 space-y-5 relative overflow-hidden group">
            <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

            {/* Header & Recessed Period Switch */}
            <div className="flex items-center justify-between gap-4 relative z-10">
                <div>
                    <span
                        className="aether-label block mb-1 transition-colors duration-300"
                        style={{ color: activeTask ? primaryColor : 'rgb(113 113 122)' }}
                    >
                        {activeTask ? activeTask.name : "All Activity"}
                    </span>
                    <h3 className="text-2xl md:text-3xl font-editorial text-white leading-none">
                        Progress
                    </h3>
                </div>

                {/* AETHER Recessed Period Switch */}
                <div className="flex gap-1 aether-switch-track rounded-full p-1 relative z-10">
                    {(['Week', 'Month'] as ViewPeriod[]).map((period) => (
                        <button
                            key={period}
                            onClick={() => setViewPeriod(period)}
                            className={`px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] transition-all duration-300 rounded-full ${viewPeriod === period
                                ? 'aether-switch-thumb text-white'
                                : 'text-zinc-500 hover:text-zinc-200'
                                }`}
                        >
                            {period}
                        </button>
                    ))}
                </div>
            </div>

            {/* Chart */}
            <div className="relative z-10 group/chart">
                <svg width={width} height={height} className="w-full overflow-visible" viewBox={`0 0 ${width} ${height}`}>
                    <defs>
                        <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor={primaryColor} stopOpacity="0.35" />
                            <stop offset="100%" stopColor={primaryColor} stopOpacity="0.0" />
                        </linearGradient>
                        <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor={primaryColor} />
                            <stop offset="100%" stopColor={primaryColor} />
                        </linearGradient>
                        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                            <feMerge>
                                <feMergeNode in="coloredBlur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>

                    {/* Grid lines */}
                    {[0, 1, 2, 3].map((i) => {
                        const y = paddingY + (i / 3) * graphHeight;
                        return <line key={i} x1={paddingX} y1={y} x2={width - paddingX} y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />;
                    })}

                    {/* Area fill */}
                    <path d={areaPath} fill="url(#chartGradient)" className="opacity-70 group-hover/chart:opacity-90 transition-opacity duration-500" />

                    {/* Line with glow */}
                    <path
                        d={linePath}
                        fill="none"
                        stroke="url(#lineGradient)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        filter="url(#glow)"
                        className="transition-all duration-500"
                    />

                    {/* Data Points on Hover */}
                    {svgPoints.map((p, i) => (
                        <circle
                            key={i}
                            cx={p.x}
                            cy={p.y}
                            r="5"
                            fill="#0a0a0c"
                            stroke={primaryColor}
                            strokeWidth="2"
                            className="opacity-0 group-hover/chart:opacity-100 transition-opacity duration-300"
                        />
                    ))}
                </svg>

                {/* X-axis labels */}
                <div className="flex justify-between px-5 mt-2">
                    {labels.map((label, i) => (
                        (i % labelStep === 0 || i === labels.length - 1) && (
                            <div key={i} className="text-[9px] font-mono text-zinc-500 uppercase tracking-[0.18em]">
                                {label}
                            </div>
                        )
                    ))}
                </div>
            </div>

            {/* Stats */}
            <div className="pt-4 border-t border-white/[0.07] flex items-baseline justify-between relative z-10">
                <div className="aether-label text-zinc-500">
                    {activeTask?.metricConfig ? `Total ${activeTask.metricConfig.unit}` : 'Total Intensity Score'}
                </div>
                <span className="text-3xl font-light text-white tabular-nums tracking-tight">{totalValue}</span>
            </div>
        </div>
    );
}

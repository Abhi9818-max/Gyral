"use client";

import { useUserData } from "@/context/user-data-context";
import { useToday } from "@/hooks/use-today";
import { Check } from "lucide-react";

export function ChecklistWidget() {
    const { tasks, records, addRecord, deleteRecord } = useUserData();
    const todayStr = useToday();

    const activeTasks = tasks.filter(t => !t.isArchived).sort((a, b) => {
        const aIsBoolean = !a.metricConfig || !a.metricConfig.phases || a.metricConfig.phases.length === 0;
        const bIsBoolean = !b.metricConfig || !b.metricConfig.phases || b.metricConfig.phases.length === 0;
        if (aIsBoolean && !bIsBoolean) return 1;
        if (!aIsBoolean && bIsBoolean) return -1;
        return 0;
    });

    const getRecordStatus = (taskId: string) => {
        const todaysRecords = records[todayStr] || [];
        const record = todaysRecords.find(r => r.taskId === taskId);
        if (!record) return { isCompleted: false, intensity: 0 };
        return { 
            isCompleted: true, 
            intensity: record.intensity === null ? 4 : record.intensity 
        };
    };

    const handleTogglePhased = async (taskId: string, targetPhase: number) => {
        const { intensity } = getRecordStatus(taskId);
        if (intensity === targetPhase) {
            // Uncheck
            await deleteRecord(todayStr, taskId);
        } else {
            // Update to target phase, passing true to silence the Streak Success Modal
            await addRecord(todayStr, taskId, targetPhase, undefined, true);
        }
    };

    const handleToggleBoolean = async (taskId: string) => {
        const { isCompleted } = getRecordStatus(taskId);
        if (isCompleted) {
            await deleteRecord(todayStr, taskId);
        } else {
            // Log as standard completion (null intensity), silence the modal
            await addRecord(todayStr, taskId, null, undefined, true);
        }
    };

    if (activeTasks.length === 0) {
        return (
            <div className="aether-card rounded-[28px] p-8 text-center text-zinc-400 text-sm font-editorial">
                No active routines to display.
            </div>
        );
    }

    // Format date nicely if possible, otherwise use todayStr
    const formattedDate = new Date(todayStr).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });

    return (
        <div className="aether-card text-zinc-200 p-5 md:p-10 rounded-[28px] transform-gpu transition-all duration-500 animate-in fade-in slide-in-from-bottom-4 max-w-4xl mx-auto w-full relative overflow-hidden">
            <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />
            
            <div className="text-center mb-6 md:mb-9">
                <p className="aether-label text-zinc-500 mb-2">
                    {formattedDate}
                </p>
                <h2 className="text-3xl md:text-5xl font-editorial tracking-tight text-white/95">
                    Daily Routine
                </h2>
            </div>

            <div className="w-full flex flex-col font-sans">
                {/* Header */}
                <div className="flex items-center px-1 pb-2.5 border-b border-white/[0.08] select-none">
                    <div className="flex-1 aether-label text-zinc-500">Protocol</div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', paddingRight: 4 }}>
                        <div style={{ width: 14, textAlign: 'center', fontSize: 9, letterSpacing: '0.12em' }} className="font-mono text-zinc-500">1</div>
                        <div style={{ width: 14, textAlign: 'center', fontSize: 9, letterSpacing: '0.12em' }} className="font-mono text-zinc-500">2</div>
                        <div style={{ width: 14, textAlign: 'center', fontSize: 9, letterSpacing: '0.12em' }} className="font-mono text-zinc-500">3</div>
                        <div style={{ width: 14, textAlign: 'center', fontSize: 9, letterSpacing: '0.12em' }} className="font-mono text-zinc-500">4</div>
                    </div>
                </div>
                
                {/* Hairline-divided Tracklist Rows */}
                <div className="flex flex-col divide-y divide-white/[0.06]">
                    {activeTasks.map((task, index) => {
                        const { isCompleted, intensity } = getRecordStatus(task.id);
                        const isBooleanTask = !task.metricConfig || !task.metricConfig.phases || task.metricConfig.phases.length === 0;

                        return (
                            <div key={task.id} className="flex items-center py-3 px-1 hover:bg-white/[0.025] transition-colors">
                                <div className="flex-1 font-normal text-zinc-200 pr-4 flex items-baseline gap-3 min-w-0">
                                    <span className="text-[10px] font-mono text-zinc-600 tabular-nums w-5 shrink-0">
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    <div className="line-clamp-2 text-[12px] md:text-[14px] tracking-wide leading-snug">
                                        {task.name}
                                    </div>
                                </div>
                                {isBooleanTask ? (
                                    <div style={{ display: 'flex', width: 74, justifyContent: 'flex-end', alignItems: 'center', paddingRight: 4 }} className="select-none">
                                        <div
                                            role="button"
                                            tabIndex={0}
                                            onClick={() => handleToggleBoolean(task.id)}
                                            style={{
                                                width: 14,
                                                height: 14,
                                                minWidth: 14,
                                                minHeight: 14,
                                                maxWidth: 14,
                                                maxHeight: 14,
                                                borderRadius: 3,
                                                border: isCompleted ? '1px solid white' : '1px solid rgba(255,255,255,0.3)',
                                                backgroundColor: isCompleted ? 'white' : 'transparent',
                                                boxShadow: isCompleted ? '0 0 8px rgba(255,255,255,0.3)' : 'none',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s',
                                                flexShrink: 0,
                                            }}
                                            title={isCompleted ? "Mark incomplete" : "Mark complete"}
                                        >
                                            {isCompleted && (
                                                <Check style={{ width: 9, height: 9 }} className="text-black stroke-[3.5]" />
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', paddingRight: 4 }}>
                                        {[1, 2, 3, 4].map((phase) => {
                                            const isChecked = intensity >= phase;
                                            return (
                                                <div
                                                    key={phase}
                                                    role="button"
                                                    tabIndex={0}
                                                    onClick={() => handleTogglePhased(task.id, phase)}
                                                    style={{
                                                        width: 14,
                                                        height: 14,
                                                        minWidth: 14,
                                                        minHeight: 14,
                                                        maxWidth: 14,
                                                        maxHeight: 14,
                                                        borderRadius: 3,
                                                        border: isChecked ? '1px solid white' : '1px solid rgba(255,255,255,0.3)',
                                                        backgroundColor: isChecked ? 'white' : 'transparent',
                                                        boxShadow: isChecked ? '0 0 8px rgba(255,255,255,0.3)' : 'none',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        cursor: 'pointer',
                                                        transition: 'all 0.3s',
                                                        flexShrink: 0,
                                                    }}
                                                    title={`Set Phase ${phase}`}
                                                >
                                                    {isChecked && (
                                                        <Check style={{ width: 9, height: 9 }} className="text-black stroke-[3.5]" />
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

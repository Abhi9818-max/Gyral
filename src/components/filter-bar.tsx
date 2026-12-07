"use client";

import { useState, useEffect } from 'react';
import { Filter, ChevronDown, Check, Pin } from 'lucide-react';
import { useUserData } from '@/context/user-data-context';

export function FilterBar() {
    const { tasks, activeFilterTaskId, setActiveFilterTaskId, defaultFilterTaskId, setDefaultFilterTask } = useUserData();
    const [isOpen, setIsOpen] = useState(false);
    const [clickCount, setClickCount] = useState(0);

    const activeTask = activeFilterTaskId ? tasks.find(t => t.id === activeFilterTaskId) : null;

    // Easter Egg: Triple Click Handler
    useEffect(() => {
        if (clickCount === 0) return;

        if (clickCount >= 3) {
            window.dispatchEvent(new CustomEvent('openDailyReview'));
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setClickCount(0);
            return;
        }

        const timer = setTimeout(() => setClickCount(0), 500);
        return () => clearTimeout(timer);
    }, [clickCount]);

    const handleSelect = (taskId: string | null) => {
        setActiveFilterTaskId(taskId);
        setIsOpen(false);
    };

    return (
        <div className="relative z-50 space-y-2.5">
            {/* Backdrop for closing */}
            {isOpen && (
                <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
            )}

            {/* AETHER Horizontal Pill Strip + Dropdown Trigger */}
            <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                    <button
                        type="button"
                        onClick={() => handleSelect(null)}
                        className={`shrink-0 px-4 py-2 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] transition-all ${
                            !activeTask
                                ? 'aether-switch-thumb text-white'
                                : 'aether-pill text-zinc-400 hover:text-white'
                        }`}
                    >
                        All Tasks
                    </button>
                    {tasks.filter(t => !t.isArchived).map(task => {
                        const isSelected = activeFilterTaskId === task.id;
                        return (
                            <button
                                key={task.id}
                                type="button"
                                onClick={() => handleSelect(isSelected ? null : task.id)}
                                className={`shrink-0 px-4 py-2 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] transition-all flex items-center gap-2 ${
                                    isSelected
                                        ? 'aether-switch-thumb text-white'
                                        : 'aether-pill text-zinc-400 hover:text-white'
                                }`}
                            >
                                <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: task.color, boxShadow: `0 0 6px ${task.color}` }}
                                />
                                <span className="truncate max-w-[120px]">{task.name}</span>
                            </button>
                        );
                    })}
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setIsOpen(!isOpen);
                        setClickCount(prev => prev + 1);
                    }}
                    className={`shrink-0 h-9 px-3.5 rounded-full aether-pill flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-300 hover:text-white relative z-50 ${isOpen ? 'border-white/30 text-white' : ''}`}
                    title="Filter & Pin Default Task"
                >
                    <Filter className="w-3.5 h-3.5 text-accent" />
                    <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-white' : ''}`} />
                </button>
            </div>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="absolute top-full right-0 w-full sm:w-80 mt-2 aether-card rounded-[24px] overflow-hidden z-30 animate-[fadeIn_0.2s_ease-out]">
                    <div className="px-4 py-2.5 border-b border-white/[0.07] flex items-center justify-between">
                        <span className="aether-label text-zinc-500">Filter Matrix</span>
                        <span className="text-[10px] font-mono text-zinc-500">{tasks.length} tasks</span>
                    </div>

                    <button
                        onClick={() => handleSelect(null)}
                        className="w-full text-left px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] hover:bg-white/[0.04] transition-colors flex items-center justify-between border-b border-white/[0.06]"
                    >
                        <span className={!activeTask ? 'text-white' : 'text-zinc-400'}>All Tasks</span>
                        {!activeTask && <Check className="w-4 h-4 text-accent" />}
                    </button>

                    <div className="max-h-64 overflow-y-auto divide-y divide-white/[0.06]">
                        {tasks.map(task => (
                            <div
                                key={task.id}
                                onClick={() => handleSelect(task.id)}
                                className="w-full text-left px-4 py-3 text-xs font-medium hover:bg-white/[0.04] transition-colors flex items-center justify-between group cursor-pointer"
                            >
                                <div className="flex items-center gap-2.5 pointer-events-none min-w-0">
                                    <div
                                        className="w-2 h-2 rounded-full shrink-0"
                                        style={{ backgroundColor: task.color, boxShadow: `0 0 6px ${task.color}` }}
                                    />
                                    <span className={`truncate tracking-wide ${activeFilterTaskId === task.id ? 'text-white font-semibold' : 'text-zinc-400 group-hover:text-white'}`}>
                                        {task.name}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2.5 shrink-0">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setDefaultFilterTask(defaultFilterTaskId === task.id ? null : task.id);
                                        }}
                                        className={`p-1 rounded-full hover:bg-white/10 transition-colors ${defaultFilterTaskId === task.id ? 'text-accent' : 'text-zinc-600 hover:text-zinc-300'}`}
                                        title={defaultFilterTaskId === task.id ? "Unset Default" : "Set as Default Dashboard View"}
                                    >
                                        <Pin className={`w-3 h-3 ${defaultFilterTaskId === task.id ? 'fill-current' : ''}`} />
                                    </button>
                                    {activeFilterTaskId === task.id && <Check className="w-4 h-4 pointer-events-none" style={{ color: task.color }} />}
                                </div>
                            </div>
                        ))}
                    </div>

                    {tasks.length === 0 && (
                        <div className="px-4 py-4 text-xs text-zinc-500 italic text-center">
                            No habits defined yet
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode, useMemo, useRef } from 'react';
import { useToday } from '@/hooks/use-today';
import { createClient } from '@/utils/supabase/client';

import { User } from '@supabase/supabase-js';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { addDays, differenceInCalendarDays, format, isBefore, subDays, parseISO } from 'date-fns';

// --- TYPES ---

export type MetricConfig = {
    unit: string;
    phases: {
        name: string;
        threshold: number;
        intensity: number;
    }[];
    noMercy?: boolean;
};

export type TaskAnalytics = {
    baselineValue: number;
    baselinePhase: number;
    baselineTime: number;
    predictedRange: [number, number];
    honestyScore: number;
    driftStatus: 'stable' | 'drifting' | 'collapsing';
    trajectory: string;
};

export type Task = {
    id: string;
    name: string;
    color: string;
    isArchived?: boolean;
    metricConfig?: MetricConfig;
};

export type Record = {
    id?: string; // Added for DB sync
    taskId: string;
    intensity: number | null; // null means standard completion, 1-4 is intensity
    value?: number; // Raw metric value
    timestamp?: string; // ISO date-time
};

export type RecordsMap = {
    [date: string]: Record[];
};

export type StreakStatus = 'safe' | 'at-risk' | 'lost';

export type PactSubTask = {
    id: string;
    text: string;
    isCompleted: boolean;
};

export type Pact = {
    id: string;
    text: string;
    isCompleted: boolean;
    shiftedCount?: number;
    createdAt?: string;
    subTasks?: PactSubTask[];
};

export type DailyPact = {
    id: string;
    text: string;
    createdAt?: string;
};

export type PactsMap = {
    [dateStr: string]: Pact[];
};

export type Note = {
    id: string;
    title: string;
    content: string;
    updatedAt: string;
};

export type LifeEvent = {
    id: string;
    user_id: string;
    event_date: string;
    title: string;
    description?: string;
    type: 'MEMORY' | 'GOAL' | 'BUCKET_LIFE' | 'BUCKET_YEAR';
    created_at?: string;
};

export type Debt = {
    id: string;
    user_id: string;
    description: string;
    amount: string;
    interest_rate?: string;
    status: 'OWED' | 'PAID';
    created_at?: string;
};

export type Vow = {
    id: string;
    text: string;
    status: 'active' | 'broken' | 'archived';
    currentStreak: number;
    maxStreak: number;
    lastCompletedDate?: string;
    startDate: string;
    brokenOn?: string;
};


export type NavItemKey = 'world' | 'bank' | 'notes' | 'messages' | 'pacts' | 'memento' | 'citadel' | 'goals' | 'achievements' | 'bucket' | 'store' | 'chat';

export const ALL_NAV_ITEMS: { key: NavItemKey, label: string, icon: string, href?: string }[] = [
    { key: 'world', label: 'World', icon: 'Globe', href: '/world' },
    { key: 'bank', label: 'Bank', icon: 'Coins', href: '/bank' },
    { key: 'store', label: 'Store', icon: 'Store', href: '/store' },
    { key: 'goals', label: 'Goals', icon: 'Flag', href: '/goals' },
    { key: 'achievements', label: 'Achievements', icon: 'Trophy', href: '/achievements' },
    { key: 'notes', label: 'Notes', icon: 'ClipboardList', href: '/notes' },
    { key: 'messages', label: 'Messages', icon: 'MessageCircle', href: '/messages' },
    { key: 'chat', label: 'Chat Rooms', icon: 'MessageSquare', href: '/chat' },
    { key: 'pacts', label: 'Pacts Modal', icon: 'ScrollText' },
    { key: 'memento', label: 'Memento Page', icon: 'Skull', href: '/memento' },
    { key: 'citadel', label: 'Pacts Page', icon: 'ScrollText', href: '/citadel' },
    { key: 'bucket', label: 'Bucket List', icon: 'Infinity', href: '/bucket-list' },
];

export type Faction = {
    id: string;
    name: string;
    sigilUrl: string;
    primaryColor: string;
    quote?: string;
};

export type Investment = {
    id: string;
    userId: string;
    amount: string;
    goal: string;
    deadline: string;
    status: 'pending' | 'completed' | 'failed';
    createdAt: string;
    completedAt?: string;
};

export const DEFAULT_FACTIONS: Faction[] = [
    {
        id: 'stark',
        name: 'House Stark',
        sigilUrl: '/factions/stark.jpg',
        primaryColor: '#94a3b8',
        quote: 'Winter is Coming.'
    },
    {
        id: 'lannister',
        name: 'House Lannister',
        sigilUrl: '/factions/lannister.jpg',
        primaryColor: '#dc2626',
        quote: 'Hear Me Roar!'
    },
    {
        id: 'targaryen',
        name: 'House Targaryen',
        sigilUrl: '/factions/targaryen.jpg',
        primaryColor: '#991b1b',
        quote: 'Fire and Blood.'
    },
    {
        id: 'baratheon',
        name: 'House Baratheon',
        sigilUrl: '/factions/baratheon.jpg',
        primaryColor: '#eab308',
        quote: 'Ours is the Fury.'
    },
    {
        id: 'tyrell',
        name: 'House Tyrell',
        sigilUrl: '/factions/tyrell.jpg',
        primaryColor: '#16a34a',
        quote: 'Growing Strong.'
    },
    {
        id: 'martell',
        name: 'House Martell',
        sigilUrl: '/factions/martell.jpg',
        primaryColor: '#ea580c',
        quote: 'Unbowed, Unbent, Unbroken.'
    },
    {
        id: 'greyjoy',
        name: 'House Greyjoy',
        sigilUrl: '/factions/greyjoy.jpg',
        primaryColor: '#0f172a',
        quote: 'We Do Not Sow.'
    },
    {
        id: 'arryn',
        name: 'House Arryn',
        sigilUrl: '/factions/arryn.jpg',
        primaryColor: '#38bdf8',
        quote: 'As High as Honor.'
    },
    {
        id: 'mormont',
        name: 'House Mormont',
        sigilUrl: '/factions/mormont.jpg',
        primaryColor: '#14532d',
        quote: 'Here We Stand.'
    },
    {
        id: 'tully',
        name: 'House Tully',
        sigilUrl: '/factions/tully.jpg',
        primaryColor: '#2563eb',
        quote: 'Family, Duty, Honor.'
    },
    {
        id: 'bolton',
        name: 'House Bolton',
        sigilUrl: '/factions/bolton.jpg',
        primaryColor: '#450a0a',
        quote: 'Our Blades Are Sharp.'
    }
];

import { StreakTier } from '../data/quotes';
import { ARTIFACTS } from '@/lib/artifacts';

interface UserDataContextType {
    tasks: Task[];
    records: RecordsMap;
    addTask: (name: string, color: string, metricConfig?: MetricConfig) => void;
    updateTask: (taskId: string, updates: Partial<Task>) => void;
    deleteTask: (taskId: string) => void;
    toggleTaskArchive: (taskId: string) => void;
    addRecord: (date: string, taskId: string, intensity: number | null, value?: number, silent?: boolean) => Promise<{ valid: boolean; mercyUsed: boolean; mercyRemaining: number }>;
    deleteRecord: (date: string, taskId: string) => void;
    getRecordsForDate: (date: string) => Record[];
    activeFilterTaskId: string | null;
    setActiveFilterTaskId: (id: string | null) => void;

    // Gamification State
    consistencyScore: number;
    currentStreak: number;
    longestStreak: number;
    streakStatus: StreakStatus;
    streakTier: StreakTier;
    streakStrength: number;
    rebuildMode: boolean;

    // Analysis Helpers
    analyzePatterns: (taskId: string) => string[];
    getAdaptiveSuggestion: (taskId: string) => string | null;
    getTaskAnalytics: (taskId: string) => TaskAnalytics | null;

    lastCompletion: { date: string, taskId: string } | null;
    setLastCompletion: (value: { date: string, taskId: string } | null) => void;
    getStreakForDate: (date: string, taskId?: string | null) => number;

    showLossModal: boolean;
    setShowLossModal: (value: boolean) => void;

    // Pacts
    pacts: PactsMap;
    addPact: (text: string, date: string, subTasks?: string[]) => Promise<void>;
    togglePact: (id: string, date: string) => Promise<void>;
    deletePact: (id: string, date: string) => Promise<void>;
    shiftPact: (id: string, currentDate: string) => Promise<void>;
    updatePactText: (id: string, date: string, newText: string) => Promise<void>;
    addPactSubTask: (pactId: string, date: string, text: string) => Promise<void>;
    togglePactSubTask: (pactId: string, date: string, subTaskId: string) => Promise<void>;
    deletePactSubTask: (pactId: string, date: string, subTaskId: string) => Promise<void>;
    updatePactSubTaskText: (pactId: string, date: string, subTaskId: string, newText: string) => Promise<void>;

    // Daily Pacts
    dailyPacts: DailyPact[];
    addDailyPact: (text: string) => Promise<void>;
    deleteDailyPact: (id: string) => Promise<void>;

    // Notes
    notes: Note[];
    addNote: (title?: string, content?: string) => Promise<Note | void>;
    updateNote: (id: string, updates: Partial<Note>) => Promise<void>;
    deleteNote: (id: string) => Promise<void>;

    lifeEvents: LifeEvent[];
    addLifeEvent: (event: Omit<LifeEvent, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
    updateLifeEvent: (id: string, updates: Partial<LifeEvent>) => Promise<void>;
    deleteLifeEvent: (id: string) => Promise<void>;

    navPreferences: NavItemKey[];
    updateNavPreferences: (prefs: NavItemKey[]) => Promise<void>;

    // Iron Bank
    debts: Debt[];
    addDebt: (debt: Omit<Debt, 'id' | 'user_id' | 'created_at' | 'status'>) => Promise<void>;
    payDebt: (id: string) => Promise<void>;

    // The Night's Watch
    vows: Vow[];
    addVow: (text: string) => Promise<void>;
    completeVowDaily: (id: string) => Promise<void>;
    extendVow: (id: string) => Promise<void>;

    // Data Management
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    restoreData: (data: any) => boolean;
    syncCloudData: () => Promise<void>;

    // Memento Mori
    birthDate: string | null;
    setBirthDate: (date: string | null) => void;


    // Preferences
    showStatsCard: boolean;
    toggleStatsCard: () => void;
    theme: string;
    setTheme: (theme: string) => void;
    language: string;
    setLanguage: (lang: string) => void;

    // User Access
    user: User | null;

    // Exile & Factions
    isExiled: boolean;
    exiledUntil: string | null;
    redeemExile: () => Promise<void>;
    breakVow: (id: string) => Promise<void>;
    restoreVowStreak: (id: string) => Promise<void>;
    getBrokenVows: (vows: Vow[]) => Vow[];
    factions: Faction[];
    currentFaction: Faction | null;
    setFaction: (factionId: string) => Promise<void>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    profile: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setProfile: (profile: any) => void;

    // Investments
    investments: Investment[];
    addInvestment: (amount: string, goal: string, deadline: string) => Promise<void>;
    completeInvestment: (id: string, success: boolean) => Promise<void>;
    ALL_NAV_ITEMS: typeof ALL_NAV_ITEMS;

    // Onboarding
    onboardingCompleted: boolean;
    completeOnboarding: (dateOfBirth: string, gender: 'male' | 'female' | 'other') => Promise<void>;
    mementoViewMode: 'life' | 'year';
    toggleMementoViewMode: () => void;

    // Artifacts
    unlockedArtifacts: string[];
    displayedArtifactId: string | null;
    equipArtifact: (artifactId: string) => Promise<void>;
    checkUnlockables: () => void;

    // Default Filter
    defaultFilterTaskId: string | null;
    setDefaultFilterTask: (taskId: string | null) => Promise<void>;

    newlyUnlockedArtifacts: string[];
    clearNewlyUnlocked: () => void;

    profileStreakMode: 'pinned' | 'combined';
    setProfileStreakMode: (mode: 'pinned' | 'combined') => Promise<void>;
    calculateAverageStreak: () => number;
    isLoaded: boolean;
    hasAchievementToday: boolean;
    noxBalance: number;
    updateNoxBalance: (amount: number) => void;
    payDebtAmount: (noxAmount: number) => Promise<void>;
}

const UserDataContext = createContext<UserDataContextType | undefined>(undefined);

type PendingPactEntry = { pact: Pact; date: string };

function isMissingColumnError(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;
    const err = error as { code?: string; message?: string; details?: string; hint?: string };
    const combined = `${err.code || ''} ${err.message || ''} ${err.details || ''} ${err.hint || ''}`.toLowerCase();
    return (
        err.code === 'PGRST204' ||
        err.code === '42703' ||
        combined.includes('schema cache') ||
        combined.includes('does not exist') ||
        combined.includes('could not find')
    );
}

function readJsonStorage<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback;
    try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
        return fallback;
    }
}

function writeJsonStorage(key: string, value: unknown) {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
        console.error(`Failed saving ${key}:`, e);
    }
}

function getLocalSubTasksMap(userId: string): { [pactId: string]: PactSubTask[] } {
    return readJsonStorage<{ [pactId: string]: PactSubTask[] }>(`diogenes-pact-subtasks-${userId}`, {});
}

function saveLocalSubTasks(userId: string, pactId: string, subTasks: PactSubTask[]) {
    const map = getLocalSubTasksMap(userId);
    map[pactId] = subTasks;
    writeJsonStorage(`diogenes-pact-subtasks-${userId}`, map);
}

function removeLocalSubTasks(userId: string, pactId: string) {
    const map = getLocalSubTasksMap(userId);
    if (pactId in map) {
        delete map[pactId];
        writeJsonStorage(`diogenes-pact-subtasks-${userId}`, map);
    }
}

function getPendingPacts(userId: string): PendingPactEntry[] {
    return readJsonStorage<PendingPactEntry[]>(`diogenes-pending-pacts-${userId}`, []);
}

function addPendingPact(userId: string, entry: PendingPactEntry) {
    const list = getPendingPacts(userId).filter(item => item.pact.id !== entry.pact.id);
    list.push(entry);
    writeJsonStorage(`diogenes-pending-pacts-${userId}`, list);
}

function removePendingPact(userId: string, pactId: string) {
    const list = getPendingPacts(userId);
    const filtered = list.filter(item => item.pact.id !== pactId);
    if (filtered.length !== list.length) {
        writeJsonStorage(`diogenes-pending-pacts-${userId}`, filtered);
    }
}

function getPendingDeletePacts(userId: string): string[] {
    return readJsonStorage<string[]>(`diogenes-pending-delete-pacts-${userId}`, []);
}

function addPendingDeletePact(userId: string, pactId: string) {
    const list = getPendingDeletePacts(userId);
    if (!list.includes(pactId)) {
        list.push(pactId);
        writeJsonStorage(`diogenes-pending-delete-pacts-${userId}`, list);
    }
}

function removePendingDeletePact(userId: string, pactId: string) {
    const list = getPendingDeletePacts(userId);
    const filtered = list.filter(id => id !== pactId);
    if (filtered.length !== list.length) {
        writeJsonStorage(`diogenes-pending-delete-pacts-${userId}`, filtered);
    }
}

async function insertPactToSupabase(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    supabaseClient: any,
    userId: string,
    pact: Pact,
    date: string
) {
    const baseRow = {
        id: pact.id,
        user_id: userId,
        text: pact.text,
        date,
        is_completed: pact.isCompleted,
    };
    const withCreatedAt = {
        ...baseRow,
        created_at: pact.createdAt || new Date().toISOString(),
    };
    const fullRow = {
        ...withCreatedAt,
        sub_tasks: pact.subTasks || [],
    };

    const first = await supabaseClient.from('pacts').insert(fullRow);
    if (!first.error) return first;

    if (isMissingColumnError(first.error)) {
        console.warn('[Pacts] Missing optional column (likely sub_tasks), retrying insert without sub_tasks...');
        const second = await supabaseClient.from('pacts').insert(withCreatedAt);
        if (!second.error) return second;

        if (isMissingColumnError(second.error)) {
            return await supabaseClient.from('pacts').insert(baseRow);
        }
        return second;
    }

    return first;
}

async function updatePactInSupabase(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    supabaseClient: any,
    pactId: string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    updates: { [key: string]: any }
) {
    const first = await supabaseClient.from('pacts').update(updates).eq('id', pactId);
    if (!first.error) return first;

    if (isMissingColumnError(first.error)) {
        const reduced = { ...updates };
        delete reduced.sub_tasks;
        if (Object.keys(reduced).length === 0) {
            return { data: null, error: null };
        }
        const second = await supabaseClient.from('pacts').update(reduced).eq('id', pactId);
        if (!second.error) return second;

        if (isMissingColumnError(second.error)) {
            delete reduced.shifted_count;
            if (Object.keys(reduced).length === 0) {
                return { data: null, error: null };
            }
            return await supabaseClient.from('pacts').update(reduced).eq('id', pactId);
        }
        return second;
    }

    return first;
}

export function UserDataProvider({ children }: { children: React.ReactNode }) {
    const todayStr = useToday();
    // --- STATE ---
    const [user, setUser] = useState<User | null>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [profile, setProfile] = useState<any>(null);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [records, setRecords] = useState<RecordsMap>({});
    const [pacts, setPacts] = useState<PactsMap>({});
    const pactsRef = useRef<PactsMap>({});
    const activeUserIdRef = useRef<string | undefined>(undefined);
    const [dailyPacts, setDailyPacts] = useState<DailyPact[]>([]);
    const [notes, setNotes] = useState<Note[]>([]);
    const [birthDate, setBirthDate] = useState<string | null>(null);
    const [mementoViewMode, setMementoViewMode] = useState<'life' | 'year'>('life');
    const [showStatsCard, setShowStatsCard] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('diogenes-show-stats');
            if (saved) {
                try { return JSON.parse(saved); } catch (e) { console.error(e); }
            }
        }
        return true;
    });
    const [theme, setThemeState] = useState('dark');
    const [language, setLanguageState] = useState('en');

    // Artifacts State
    const [unlockedArtifacts, setUnlockedArtifacts] = useState<string[]>([]);
    const [unlockedArtifactsWithDates, setUnlockedArtifactsWithDates] = useState<{ id: string; unlocked_at: string }[]>([]);
    const [displayedArtifactId, setDisplayedArtifactId] = useState<string | null>(null);

    const [isLoaded, setIsLoaded] = useState(false);
    const [activeFilterTaskId, setActiveFilterTaskId] = useState<string | null>(null);
    const [defaultFilterTaskId, setDefaultFilterTaskIdState] = useState<string | null>(null);
    const [profileStreakMode, setProfileStreakModeState] = useState<'pinned' | 'combined'>('pinned');

    // Stats
    const [consistencyScore, setConsistencyScore] = useState(0);
    // Gamification
    const [currentStreak, setCurrentStreak] = useState(0);
    const [longestStreak, setLongestStreak] = useState(0);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [streakStatus, setStreakStatus] = useState<StreakStatus>('safe');
    const [streakTier, setStreakTier] = useState<StreakTier>('spark');
    const [streakStrength, setStreakStrength] = useState(0);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [rebuildMode, setRebuildMode] = useState(false);

    const [lastCompletion, setLastCompletion] = useState<{ date: string, taskId: string } | null>(null);
    const [showLossModal, setShowLossModal] = useState(false);

    // New Life Events
    const [lifeEvents, setLifeEvents] = useState<LifeEvent[]>([]);
    const [debts, setDebts] = useState<Debt[]>([]);
    const [vows, setVows] = useState<Vow[]>([]);
    const [isExiled, setIsExiled] = useState(false);
    const [exiledUntil, setExiledUntil] = useState<string | null>(null);
    const [factions, setFactions] = useState<Faction[]>([]);
    const [currentFaction, setCurrentFaction] = useState<Faction | null>(null);
    const [navPreferences, setNavPreferences] = useState<NavItemKey[]>(['world', 'bank', 'goals']);
    const [investments, setInvestments] = useState<Investment[]>([]);
    const [onboardingCompleted, setOnboardingCompleted] = useState(false);
    const [noxBalance, setNoxBalance] = useState<number>(0);

    const supabase = createClient();

    const [loadedUserId, setLoadedUserId] = useState<string | null>(null);

    const resetStates = () => {
        setTasks([]);
        setRecords({});
        pactsRef.current = {};
        setPacts({});
        setDailyPacts([]);
        setNotes([]);
        setBirthDate(null);
        setProfile(null);
        setUnlockedArtifacts([]);
        setDisplayedArtifactId(null);
        setNavPreferences(['world', 'bank', 'goals']);
        setDebts([]);
        setVows([]);
        setInvestments([]);
        setCurrentFaction(null);
        setIsExiled(false);
        setExiledUntil(null);
        setNoxBalance(0);
        setOnboardingCompleted(false);
        setLoadedUserId(null);
    };

    // --- INITIAL DATA LOADING & AUTH SYNC ---
    const loadData = async (currentUser: User | null) => {
        setIsLoaded(false);

        if (currentUser) {
            // Load user-specific localStorage cache immediately for instant UI render
            const suffix = `-${currentUser.id}`;
            const savedTasks = localStorage.getItem(`diogenes-tasks${suffix}`);
            const savedRecords = localStorage.getItem(`diogenes-records${suffix}`);
            const savedPacts = localStorage.getItem(`diogenes-pacts${suffix}`);
            const savedNotes = localStorage.getItem(`diogenes-notes${suffix}`);
            const savedBirthDate = localStorage.getItem(`diogenes-birth-date${suffix}`);
            const savedShowStats = localStorage.getItem(`diogenes-show-stats${suffix}`);
            const savedTheme = localStorage.getItem(`diogenes-theme${suffix}`);
            const savedLang = localStorage.getItem(`diogenes-lang${suffix}`);
            const savedNav = localStorage.getItem(`diogenes-nav-prefs${suffix}`);
            const savedFaction = localStorage.getItem(`diogenes-current-faction${suffix}`);
            const savedNox = localStorage.getItem(`diogenes-nox-balance${suffix}`);
            const savedDebts = localStorage.getItem(`diogenes-debts${suffix}`);
            const savedMementoMode = localStorage.getItem(`diogenes-memento-mode${suffix}`);
            const savedProfileStreakMode = localStorage.getItem(`diogenes-profile-streak-mode${suffix}`);
            const savedDefaultFilter = localStorage.getItem(`diogenes-default-filter${suffix}`);

            if (savedTasks) try { setTasks(JSON.parse(savedTasks)); } catch (e) { console.error(e); }
            if (savedRecords) try { setRecords(JSON.parse(savedRecords)); } catch (e) { console.error(e); }
            if (savedPacts) try {
                const parsedPacts = JSON.parse(savedPacts);
                pactsRef.current = parsedPacts;
                setPacts(parsedPacts);
            } catch (e) { console.error(e); }
            if (savedNotes) try { setNotes(JSON.parse(savedNotes)); } catch (e) { console.error(e); }
            if (savedBirthDate) setBirthDate(savedBirthDate);
            if (savedShowStats) try { setShowStatsCard(JSON.parse(savedShowStats)); } catch (e) { console.error(e); }
            if (savedTheme) setThemeState(savedTheme);
            if (savedLang) setLanguageState(savedLang);
            if (savedNav) try { setNavPreferences(JSON.parse(savedNav)); } catch (e) { console.error(e); }
            if (savedFaction) try { setCurrentFaction(JSON.parse(savedFaction)); } catch (e) { console.error(e); }
            if (savedNox) setNoxBalance(parseInt(savedNox) || 0);
            if (savedDebts) try { setDebts(JSON.parse(savedDebts)); } catch (e) { console.error(e); }
            if (savedMementoMode) setMementoViewMode(savedMementoMode as 'life' | 'year');
            if (savedProfileStreakMode) setProfileStreakModeState(savedProfileStreakMode as 'pinned' | 'combined');
            if (savedDefaultFilter) {
                setDefaultFilterTaskIdState(savedDefaultFilter);
                setActiveFilterTaskId(savedDefaultFilter);
            }

            try {
                const [
                    tasksRes,
                    recordsRes,
                    pactsRes,
                    dailyPactsRes,
                    notesRes,
                    settingsRes,
                    lifeEventsRes,
                    debtsRes,
                    vowsRes,
                    factionsRes,
                    profileRes,
                    investmentsRes
                ] = await Promise.all([
                    supabase.from('tasks').select('*').then(r => r, e => ({ data: null, error: e })),
                    supabase.from('records').select('*').then(r => r, e => ({ data: null, error: e })),
                    supabase.from('pacts').select('*').then(r => r, e => ({ data: null, error: e })),
                    supabase.from('daily_pacts').select('*').then(r => r, e => ({ data: null, error: e })),
                    supabase.from('notes').select('*').then(r => r, e => ({ data: null, error: e })),
                    supabase.from('user_settings').select('*').single().then(r => r, e => ({ data: null, error: e })),
                    supabase.from('life_events').select('*').order('event_date', { ascending: true }).then(r => r, e => ({ data: null, error: e })),
                    supabase.from('debts').select('*').order('created_at', { ascending: false }).then(r => r, e => ({ data: null, error: e })),
                    supabase.from('vows').select('*').then(r => r, e => ({ data: null, error: e })),
                    supabase.from('factions').select('*').then(r => r, e => ({ data: null, error: e })),
                    supabase.from('profiles').select('*').eq('id', currentUser.id).single().then(r => r, e => ({ data: null, error: e })),
                    supabase.from('investments').select('*').order('created_at', { ascending: false }).then(r => r, e => ({ data: null, error: e }))
                ]);

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                let dbTasks: any[] | null = tasksRes.data;
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                let dbRecords: any[] | null = recordsRes.data;

                if (tasksRes.error) console.error("Error loading tasks:", tasksRes.error);
                if (dbTasks) {
                    setTasks(dbTasks.map(t => ({
                        id: t.id,
                        name: t.name,
                        color: t.color,
                        isArchived: t.is_archived,
                        metricConfig: t.metric_config
                    })));
                }

                if (recordsRes.error) console.error("Error loading records:", recordsRes.error);
                if (dbRecords) {
                    const newRecords: RecordsMap = {};
                    dbRecords.forEach(r => {
                        if (!newRecords[r.date]) newRecords[r.date] = [];
                        newRecords[r.date].push({
                            id: r.id,
                            taskId: r.task_id,
                            intensity: r.intensity,
                            value: r.value,
                            timestamp: r.timestamp
                        });
                    });
                    setRecords(newRecords);
                }

                const dbDailyPacts = dailyPactsRes.data;
                if (dailyPactsRes.error) console.error("Error loading daily pacts:", dailyPactsRes.error);
                let loadedDailyPacts: DailyPact[] = [];
                if (dbDailyPacts) {
                    loadedDailyPacts = dbDailyPacts.map(dp => ({
                        id: dp.id,
                        text: dp.text,
                        createdAt: dp.created_at
                    }));
                    setDailyPacts(loadedDailyPacts);
                }

                const dbPacts = pactsRes.data;
                if (pactsRes.error) {
                    console.error("Error loading pacts, keeping local cache:", pactsRes.error);
                } else if (dbPacts) {
                    const uid = currentUser.id;
                    const localSubTasksMap = getLocalSubTasksMap(uid);
                    const pendingDeletes = new Set(getPendingDeletePacts(uid));
                    const pendingPacts = getPendingPacts(uid);

                    if (pendingDeletes.size > 0) {
                        for (const delId of pendingDeletes) {
                            supabase.from('pacts').delete().eq('id', delId).then(({ error }) => {
                                if (!error) removePendingDeletePact(uid, delId);
                            });
                        }
                    }

                    const newPacts: PactsMap = {};
                    const dbPactIds = new Set<string>();
                    dbPacts.forEach(p => {
                        if (pendingDeletes.has(p.id)) return;
                        dbPactIds.add(p.id);
                        const d = p.date;
                        if (!newPacts[d]) newPacts[d] = [];
                        const resolvedSubTasks: PactSubTask[] = Array.isArray(p.sub_tasks)
                            ? (p.sub_tasks.length > 0 ? p.sub_tasks : (localSubTasksMap[p.id] || []))
                            : (localSubTasksMap[p.id] || []);
                        newPacts[d].push({
                            id: p.id,
                            text: p.text,
                            isCompleted: p.is_completed,
                            shiftedCount: p.shifted_count,
                            createdAt: p.created_at,
                            subTasks: resolvedSubTasks
                        });
                    });

                    // Merge and retry any locally created pacts that haven't landed in DB yet
                    for (const pending of pendingPacts) {
                        if (pendingDeletes.has(pending.pact.id) || dbPactIds.has(pending.pact.id)) {
                            removePendingPact(uid, pending.pact.id);
                            continue;
                        }
                        const dayList = newPacts[pending.date] || [];
                        const existsByText = dayList.some(
                            p => p.text.trim().toLowerCase() === pending.pact.text.trim().toLowerCase()
                        );
                        if (!existsByText) {
                            if (!newPacts[pending.date]) newPacts[pending.date] = [];
                            newPacts[pending.date].push(pending.pact);
                            insertPactToSupabase(supabase, uid, pending.pact, pending.date).then(({ error }) => {
                                if (!error) removePendingPact(uid, pending.pact.id);
                            });
                        } else {
                            removePendingPact(uid, pending.pact.id);
                        }
                    }

                    // Auto-inject daily pacts if today has none
                    if (!newPacts[todayStr] && loadedDailyPacts.length > 0) {
                        const autoPacts = loadedDailyPacts.map(dp => ({
                            id: crypto.randomUUID(),
                            text: dp.text,
                            isCompleted: false
                        }));
                        newPacts[todayStr] = autoPacts;

                        // Async insert to DB
                        const inserts = autoPacts.map(p => ({
                            id: p.id,
                            user_id: currentUser.id,
                            text: p.text,
                            date: todayStr,
                            is_completed: false
                        }));
                        supabase.from('pacts').insert(inserts).then(({ error }) => {
                            if (error) console.error("Failed auto-injecting daily pacts:", error);
                        });
                    }

                    pactsRef.current = newPacts;
                    setPacts(newPacts);
                }

                const dbNotes = notesRes.data;
                if (notesRes.error) console.error("Error loading notes:", notesRes.error);
                if (dbNotes) {
                    setNotes(dbNotes.map(n => ({
                        id: n.id,
                        title: n.title,
                        content: n.content,
                        updatedAt: n.updated_at
                    })));
                }

                const dbSettings = settingsRes.data;
                if (settingsRes.error) console.error("Error loading settings:", settingsRes.error);
                if (dbSettings) {
                    setBirthDate(dbSettings.birth_date);
                    if (dbSettings.show_stats_card !== undefined) setShowStatsCard(dbSettings.show_stats_card);
                    if (dbSettings.theme) setThemeState(dbSettings.theme);
                    if (dbSettings.language) setLanguageState(dbSettings.language);

                    if (dbSettings.default_filter_task_id) {
                        setDefaultFilterTaskIdState(dbSettings.default_filter_task_id);
                        setActiveFilterTaskId(dbSettings.default_filter_task_id);
                    }

                    if (dbSettings.profile_streak_mode) {
                        setProfileStreakModeState(dbSettings.profile_streak_mode as 'pinned' | 'combined');
                    }

                    // Re-use is_exiled & exiled_until from settings
                    setIsExiled(dbSettings.is_exiled || false);
                    setExiledUntil(dbSettings.exiled_until || null);
                }

                const dbLifeEvents = lifeEventsRes.data;
                if (lifeEventsRes.error) console.error("Error loading life events:", lifeEventsRes.error);
                if (dbLifeEvents) setLifeEvents(dbLifeEvents as LifeEvent[]);

                const dbDebts = debtsRes.data;
                if (debtsRes.error) console.error("Error loading debts:", debtsRes.error);
                if (dbDebts) setDebts(dbDebts as Debt[]);

                const dbVows = vowsRes.data;
                if (vowsRes.error) console.error("Error loading vows:", vowsRes.error);
                if (dbVows) {
                    const loadedVows = dbVows.map(v => ({
                        id: v.id,
                        text: v.text,
                        status: v.status,
                        currentStreak: v.current_streak,
                        maxStreak: v.max_streak,
                        lastCompletedDate: v.last_completed_date,
                        startDate: v.start_date,
                        brokenOn: v.broken_on
                    }));
                    setVows(loadedVows);
                }

                const dbFactions = factionsRes.data;
                if (factionsRes.error) console.error("Error loading factions:", factionsRes.error);

                // Seed missing factions if user is login
                if (dbFactions) {
                    const missingFactions = DEFAULT_FACTIONS.filter(df => !dbFactions.find(f => f.name === df.name));
                    if (missingFactions.length > 0) {
                        console.log("Seeding missing factions:", missingFactions.map(f => f.name));
                        supabase.from('factions').insert(missingFactions.map(f => ({
                            name: f.name,
                            sigil_url: f.sigilUrl,
                            primary_color: f.primaryColor,
                            quote: f.quote
                        }))).then(({ error }) => {
                            if (error) console.warn("Factions seeded failed (likely RLS). Run advanced-features.sql manually.", error.message);
                            // Re-fetch to get new IDs
                            supabase.from('factions').select('*').then(({ data: reFetched }) => {
                                const available = reFetched || dbFactions || [];
                                const mapped = DEFAULT_FACTIONS.map(df => {
                                    const dbMatch = available.find(f => f.name === df.name);
                                    return dbMatch ? { ...df, id: dbMatch.id } : df;
                                });
                                setFactions(mapped);
                            });
                        });
                    } else {
                        const mapped = DEFAULT_FACTIONS.map(df => {
                            const dbMatch = dbFactions.find(f => f.name === df.name);
                            return dbMatch ? { ...df, id: dbMatch.id } : df;
                        });
                        setFactions(mapped);
                    }
                } else {
                    setFactions(DEFAULT_FACTIONS);
                }

                const profileData = profileRes.data;
                if (profileRes.error) console.error("Error loading profile:", profileRes.error);
                if (profileData) {
                    setProfile(profileData);
                    setNoxBalance(profileData.nox_balance || 0);

                    const isOnboardingComplete = profileData.onboarding_completed === true;
                    setOnboardingCompleted(isOnboardingComplete);

                    if (isOnboardingComplete && profileData.date_of_birth) {
                        setBirthDate(profileData.date_of_birth);
                    }

                    if (profileData.navigation_preferences) {
                        setNavPreferences(profileData.navigation_preferences as NavItemKey[]);
                    }
                    if (profileData.faction_id && dbFactions) {
                        const dbMatch = dbFactions.find((f: any) => f.id === profileData.faction_id);
                        if (dbMatch) {
                            const localMatch = DEFAULT_FACTIONS.find(df => df.name === dbMatch.name);
                            if (localMatch) {
                                setCurrentFaction({ ...localMatch, id: dbMatch.id });
                            }
                        }
                    }
                }

                const savedLocalFaction = localStorage.getItem('diogenes-current-faction');
                if (savedLocalFaction && !currentFaction) {
                    try {
                        const parsed = JSON.parse(savedLocalFaction);
                        setCurrentFaction((prev) => prev || parsed);
                    } catch (e) { console.error(e); }
                }

                const dbInvestments = investmentsRes.data;
                if (investmentsRes.error) console.error("Error loading investments:", investmentsRes.error);
                if (dbInvestments) setInvestments(dbInvestments as Investment[]);

                if (dbSettings && dbSettings.last_audit_date) {
                    const lastAudit = new Date(dbSettings.last_audit_date);
                    const yesterday = subDays(new Date(), 1);

                    if (isBefore(lastAudit, yesterday)) {
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        const missed: any[] = [];
                        let checkDate = addDays(lastAudit, 1);
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        const recordsMap: { [key: string]: any[] } = {};
                        const dbRecordsData = dbRecords || [];
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        dbRecordsData.forEach((r: any) => {
                            if (!recordsMap[r.date]) recordsMap[r.date] = [];
                            recordsMap[r.date].push(r);
                        });

                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        const activeTasks = (dbTasks || []).filter((t: any) => !t.is_archived);

                        while (isBefore(checkDate, new Date()) && differenceInCalendarDays(new Date(), checkDate) >= 1) {
                            const dateStr = format(checkDate, 'yyyy-MM-dd');
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            activeTasks.forEach((task: any) => {
                                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                const hasRecord = recordsMap[dateStr]?.some((r: any) => r.task_id === task.id);
                                if (!hasRecord) {
                                    missed.push({
                                        user_id: currentUser.id,
                                        description: `Missed ${task.name} on ${dateStr}`,
                                        amount: '3 Nox',
                                        status: 'OWED',
                                        created_at: new Date().toISOString()
                                    });
                                }
                            });
                            checkDate = addDays(checkDate, 1);
                        }

                        if (missed.length > 0) {
                            const { error: debtError } = await supabase.from('debts').insert(missed);
                            if (!debtError) {
                                const { data: newDebts } = await supabase.from('debts').select('*').eq('status', 'OWED').order('created_at', { ascending: false });
                                if (newDebts) setDebts(newDebts as Debt[]);
                            }
                        }

                        await supabase.from('user_settings').update({
                            last_audit_date: format(subDays(new Date(), 1), 'yyyy-MM-dd')
                        }).eq('user_id', currentUser.id);
                    }
                }
            } catch (error) {
                console.error("Error loading cloud data:", error);
            }
        } else {
            // FETCH FROM LOCAL STORAGE (Guest Mode)
            const savedTasks = localStorage.getItem('diogenes-tasks');
            const savedRecords = localStorage.getItem('diogenes-records');
            const savedPacts = localStorage.getItem('diogenes-pacts');
            const savedNotes = localStorage.getItem('diogenes-notes');
            const savedBirthDate = localStorage.getItem('diogenes-birth-date');

            if (savedTasks) try { setTasks(JSON.parse(savedTasks)); } catch (e) { console.error(e); }
            if (savedRecords) try { setRecords(JSON.parse(savedRecords)); } catch (e) { console.error(e); }
            if (savedPacts) try {
                const parsedPacts = JSON.parse(savedPacts);
                pactsRef.current = parsedPacts;
                setPacts(parsedPacts);
            } catch (e) { console.error(e); }
            if (savedNotes) try { setNotes(JSON.parse(savedNotes)); } catch (e) { console.error(e); }
            if (savedBirthDate) setBirthDate(savedBirthDate);
            const savedShowStats = localStorage.getItem('diogenes-show-stats');
            if (savedShowStats) setShowStatsCard(JSON.parse(savedShowStats));
            const savedTheme = localStorage.getItem('diogenes-theme');
            if (savedTheme) setThemeState(savedTheme);
            const savedLang = localStorage.getItem('diogenes-lang');
            if (savedLang) setLanguageState(savedLang);
            const savedNav = localStorage.getItem('diogenes-nav-prefs');
            if (savedNav) try { setNavPreferences(JSON.parse(savedNav)); } catch (e) { console.error(e); }
            const savedFaction = localStorage.getItem('diogenes-current-faction');
            if (savedFaction) try { setCurrentFaction(JSON.parse(savedFaction)); } catch (e) { console.error(e); }
            const savedMementoMode = localStorage.getItem('diogenes-memento-mode');
            if (savedMementoMode) setMementoViewMode(savedMementoMode as 'life' | 'year');

            const savedDefaultFilter = localStorage.getItem('diogenes-default-filter');
            if (savedDefaultFilter) {
                setDefaultFilterTaskIdState(savedDefaultFilter);
                setActiveFilterTaskId(savedDefaultFilter);
            }

            const savedProfileStreakMode = localStorage.getItem('diogenes-profile-streak-mode');
            if (savedProfileStreakMode) {
                setProfileStreakModeState(savedProfileStreakMode as 'pinned' | 'combined');
            }
            const savedNox = localStorage.getItem('diogenes-nox-balance');
            if (savedNox) setNoxBalance(parseInt(savedNox) || 0);
            const savedDebts = localStorage.getItem('diogenes-debts');
            if (savedDebts) try { setDebts(JSON.parse(savedDebts)); } catch (e) { console.error(e); }
        }

        setIsLoaded(true);
        setLoadedUserId(currentUser?.id || 'guest');
    };

    const syncCloudData = async () => {
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        setUser(currentUser);
        await loadData(currentUser);
    };

    useEffect(() => {
        let active = true;
        let initialHandled = false;

        const initAuthAndLoad = async () => {
            let resolvedUser: User | null = null;
            try {
                const { data: { user: initialUser }, error } = await supabase.auth.getUser();
                if (initialUser) {
                    resolvedUser = initialUser;
                } else if (error) {
                    // Offline or transient network error: fall back to cached local session
                    const { data: { session } } = await supabase.auth.getSession();
                    resolvedUser = session?.user ?? null;
                }
            } catch {
                const { data: { session } } = await supabase.auth.getSession();
                resolvedUser = session?.user ?? null;
            }

            if (!active) return;
            initialHandled = true;
            activeUserIdRef.current = resolvedUser?.id || 'guest';
            setUser(resolvedUser);
            await loadData(resolvedUser);
        };

        initAuthAndLoad();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (!active) return;
            if (event === 'INITIAL_SESSION' && !initialHandled) return;

            const currentUser = session?.user ?? null;
            const nextId = currentUser?.id || 'guest';

            if (event === 'TOKEN_REFRESHED' && activeUserIdRef.current === nextId) {
                setUser(currentUser);
                return;
            }

            if (event === 'SIGNED_OUT') {
                activeUserIdRef.current = 'guest';
                setUser(null);
                resetStates();
                loadData(null);
                return;
            }

            if (activeUserIdRef.current !== nextId || event === 'SIGNED_IN') {
                activeUserIdRef.current = nextId;
                setUser(currentUser);
                if (currentUser) {
                    loadData(currentUser);
                } else {
                    resetStates();
                    loadData(null);
                }
            }
        });

        return () => {
            active = false;
            subscription.unsubscribe();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [todayStr]);

    // Automatically inject daily pacts on midnight rollover
    useEffect(() => {
        if (!isLoaded || !user || dailyPacts.length === 0) return;
        if (pactsRef.current[todayStr]) return;

        const autoPacts: Pact[] = dailyPacts.map(dp => ({
            id: crypto.randomUUID(),
            text: dp.text,
            isCompleted: false
        }));

        const nextPacts = { ...pactsRef.current, [todayStr]: autoPacts };
        pactsRef.current = nextPacts;
        setPacts(nextPacts);

        // Async insert to DB
        const inserts = autoPacts.map(p => ({
            id: p.id,
            user_id: user.id,
            text: p.text,
            date: todayStr,
            is_completed: false
        }));

        supabase.from('pacts').insert(inserts).then(({ error }) => {
            if (error) console.error("Failed auto-injecting daily pacts at midnight:", error);
        });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [todayStr, user, dailyPacts, isLoaded]);

    // --- LOCAL STORAGE BACKUP ---
    useEffect(() => {
        const currentUserId = user?.id || 'guest';
        if (isLoaded && loadedUserId === currentUserId) {
            const suffix = user ? `-${user.id}` : '';
            localStorage.setItem(`diogenes-tasks${suffix}`, JSON.stringify(tasks));
            localStorage.setItem(`diogenes-records${suffix}`, JSON.stringify(records));
            localStorage.setItem(`diogenes-pacts${suffix}`, JSON.stringify(pacts));
            localStorage.setItem(`diogenes-notes${suffix}`, JSON.stringify(notes));
            if (birthDate) localStorage.setItem(`diogenes-birth-date${suffix}`, birthDate);
            localStorage.setItem(`diogenes-show-stats${suffix}`, JSON.stringify(showStatsCard));
            localStorage.setItem(`diogenes-theme${suffix}`, theme);
            localStorage.setItem(`diogenes-lang${suffix}`, language);
            localStorage.setItem(`diogenes-nav-prefs${suffix}`, JSON.stringify(navPreferences));
            localStorage.setItem(`diogenes-nox-balance${suffix}`, noxBalance.toString());
            localStorage.setItem(`diogenes-debts${suffix}`, JSON.stringify(debts));
            localStorage.setItem(`diogenes-current-faction${suffix}`, currentFaction ? JSON.stringify(currentFaction) : '');
            localStorage.setItem(`diogenes-memento-mode${suffix}`, mementoViewMode);
            localStorage.setItem(`diogenes-profile-streak-mode${suffix}`, profileStreakMode);
            localStorage.setItem(`diogenes-default-filter${suffix}`, defaultFilterTaskId || '');
        }
    }, [tasks, records, pacts, notes, birthDate, isLoaded, user, loadedUserId, showStatsCard, theme, language, navPreferences, noxBalance, debts, currentFaction, mementoViewMode, profileStreakMode, defaultFilterTaskId]);

    // --- THEME APPLICATION ---
    useEffect(() => {
        const root = document.documentElement;
        root.classList.remove('theme-midnight', 'theme-obsidian');
        if (theme === 'midnight') root.classList.add('theme-midnight');
        if (theme === 'obsidian') root.classList.add('theme-obsidian');

        // Apply House Color if pledged
        if (currentFaction) {
            root.style.setProperty('--accent', currentFaction.primaryColor);
            root.style.setProperty('--accent-glow', `${currentFaction.primaryColor}60`);
        } else {
            // Default Emerald
            root.style.setProperty('--accent', '#34d399');
            root.style.setProperty('--accent-glow', '#34d39960');
        }
    }, [theme, currentFaction]);

    // --- LIFE EVENTS ---
    const fetchLifeEvents = async () => {
        const { data } = await supabase.from('life_events').select('*').order('event_date', { ascending: true });
        if (data) setLifeEvents(data as LifeEvent[]);
    };

    const addLifeEvent = async (event: Omit<LifeEvent, 'id' | 'user_id' | 'created_at'>) => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("User session not found.");

        const { error } = await supabase.from('life_events').insert({
            user_id: user.id,
            ...event
        });

        if (!error) {
            await fetchLifeEvents();
        } else {
            console.error("Error adding life event:", error);
            throw error;
        }
    };

    const deleteLifeEvent = async (id: string) => {
        const currentItem = lifeEvents.find(e => e.id === id);
        if (currentItem) {
            const isCompleted = currentItem.description?.includes('[DONE]') || false;
            const isYearlyOrLifetime = currentItem.type === 'BUCKET_YEAR' || currentItem.type === 'BUCKET_LIFE';
            if (isCompleted && isYearlyOrLifetime) {
                updateNoxBalance(-50);
            }
        }
        const { error } = await supabase.from('life_events').delete().match({ id });
        if (!error) {
            setLifeEvents(prev => prev.filter(e => e.id !== id));
        }
    };

    const updateLifeEvent = async (id: string, updates: Partial<LifeEvent>) => {
        const currentItem = lifeEvents.find(e => e.id === id);
        if (currentItem && updates.description !== undefined) {
            const wasCompleted = currentItem.description?.includes('[DONE]') || false;
            const isCompleted = updates.description.includes('[DONE]');
            if (wasCompleted !== isCompleted) {
                const isYearlyOrLifetime = currentItem.type === 'BUCKET_YEAR' || currentItem.type === 'BUCKET_LIFE';
                if (isYearlyOrLifetime) {
                    updateNoxBalance(isCompleted ? 50 : -50);
                }
            }
        }
        const { error } = await supabase.from('life_events').update(updates).match({ id });
        if (!error) {
            setLifeEvents(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
        } else {
            console.error("Error updating life event:", error);
        }
    };

    // --- DEBTS ---
    const fetchDebts = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase.from('debts').select('*').order('created_at', { ascending: false });
        if (data) setDebts(data as Debt[]);
    };

    const addDebt = async (debt: Omit<Debt, 'id' | 'user_id' | 'created_at' | 'status'>) => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { error } = await supabase.from('debts').insert({
            user_id: user.id,
            status: 'OWED',
            ...debt
        });

        if (!error) {
            await fetchDebts();
        } else {
            console.error("Error adding debt:", error);
        }
    };

    const payDebt = async (id: string) => {
        if (user) {
            const { error } = await supabase.from('debts').update({ status: 'PAID' }).match({ id });
            if (!error) {
                await fetchDebts();
            }
        } else {
            setDebts(prev => prev.map(d => d.id === id ? { ...d, status: 'PAID' as const } : d));
        }
    };

    const payDebtAmount = async (noxAmount: number) => {
        if (noxAmount <= 0) return;

        updateNoxBalance(-noxAmount);
        const debtToClear = noxAmount / 2;
        let remainingPayment = debtToClear;

        const outstanding = debts
            .filter(d => d.status === 'OWED')
            .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());

        if (user) {
            for (const debt of outstanding) {
                if (remainingPayment <= 0) break;

                const debtAmt = parseFloat(debt.amount.replace(/[^0-9.]/g, ''));
                const debtVal = isNaN(debtAmt) ? 3 : debtAmt;

                if (remainingPayment >= debtVal) {
                    await supabase.from('debts').update({ status: 'PAID' }).match({ id: debt.id });
                    remainingPayment -= debtVal;
                } else {
                    const remainingDebtVal = debtVal - remainingPayment;
                    await supabase.from('debts').update({ amount: `${remainingDebtVal} Nox` }).match({ id: debt.id });
                    await supabase.from('debts').insert({
                        user_id: user.id,
                        description: `[Partial Pay] ${debt.description}`,
                        amount: `${remainingPayment} Nox`,
                        status: 'PAID'
                    });
                    remainingPayment = 0;
                }
            }
            await fetchDebts();
        } else {
            // Guest mode
            setDebts(prev => {
                let updatedDebts = [...prev];
                for (const debt of outstanding) {
                    if (remainingPayment <= 0) break;

                    const debtAmt = parseFloat(debt.amount.replace(/[^0-9.]/g, ''));
                    const debtVal = isNaN(debtAmt) ? 3 : debtAmt;

                    if (remainingPayment >= debtVal) {
                        updatedDebts = updatedDebts.map(d => d.id === debt.id ? { ...d, status: 'PAID' as const } : d);
                        remainingPayment -= debtVal;
                    } else {
                        const remainingDebtVal = debtVal - remainingPayment;
                        updatedDebts = updatedDebts.map(d => d.id === debt.id ? { ...d, amount: `${remainingDebtVal} Nox` } : d);
                        updatedDebts.push({
                            id: crypto.randomUUID(),
                            user_id: 'guest',
                            description: `[Partial Pay] ${debt.description}`,
                            amount: `${remainingPayment} Nox`,
                            status: 'PAID',
                            created_at: new Date().toISOString()
                        });
                        remainingPayment = 0;
                    }
                }
                return updatedDebts;
            });
        }
    };

    const updateNoxBalanceInDb = async (newBalance: number) => {
        const suffix = user ? `-${user.id}` : '';
        if (!user) {
            localStorage.setItem('diogenes-nox-balance', newBalance.toString());
            return;
        }

        try {
            const { error } = await supabase.from('profiles').update({ nox_balance: newBalance }).eq('id', user.id);
            if (error) {
                console.warn("Failed to save Nox balance to database (likely column not added yet). Saving to local storage.", error.message);
                localStorage.setItem(`diogenes-nox-balance${suffix}`, newBalance.toString());
            }
        } catch (e) {
            console.error("Error updating nox balance in database:", e);
            localStorage.setItem(`diogenes-nox-balance${suffix}`, newBalance.toString());
        }
    };

    const updateNoxBalance = (amount: number) => {
        setNoxBalance(prev => {
            const newBal = Math.max(0, prev + amount);
            updateNoxBalanceInDb(newBal);
            return newBal;
        });
    };

    // --- HELPERS (Streak Calc) ---
    const calculateStreak = (currentRecords: RecordsMap, filterTaskId: string | null = null, anchorDateStr?: string) => {
        const sortedDates = Object.keys(currentRecords).sort((a, b) => b.localeCompare(a));
        if (sortedDates.length === 0) return 0;

        // --- Mercy Rule Helper ---
        // Pre-calculates valid dates for a given month/year context
        const analyzeMonthValidity = (monthKey: string, filterTId: string | null) => {
            const validDays = new Set<string>();
            const [yearStr, monthStr] = monthKey.split('-');
            const year = parseInt(yearStr);
            const month = parseInt(monthStr);

            // If combined streak, we need to check ALL tasks. 
            // A day is valid if ANY task is valid on that day.
            const tasksToCheck = filterTId ? tasks.filter(t => t.id === filterTId) : tasks;

            tasksToCheck.forEach(task => {
                const metricConfig = task.metricConfig;
                const phase1 = metricConfig?.phases?.[0];
                const threshold = phase1?.threshold || 0;

                // 1. Get all records for this task in this month
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const monthlyRecords = Object.entries(currentRecords).filter(([date, _]) => {
                    const d = new Date(date);
                    return d.getFullYear() === year && d.getMonth() === month;
                }).map(([date, recs]) => ({
                    date,
                    records: recs.filter(r => r.taskId === task.id)
                })).filter(entry => entry.records.length > 0);

                // 2. Sort Chronologically (Day 1 -> Day 31) to apply mercy correctly
                monthlyRecords.sort((a, b) => a.date.localeCompare(b.date));

                // 3. Apply Mercy Check
                let mercyUsed = 0;

                monthlyRecords.forEach(entry => {
                    // Calculate total value for day
                    // If no value, assume standard completion (1) unless thresholds exist?
                    // Actually if threshold > 0 and value is undefined/0, it's Low.
                    const dayValue = entry.records.reduce((sum, r) => sum + (r.value || 0), 0);
                    // eslint-disable-next-line @typescript-eslint/no-unused-vars
                    const dayIntensity = Math.max(...entry.records.map(r => r.intensity || 0));

                    // Check if passed (either value threshold or intensity override if we want?)
                    // Prompt says "specific task logged is less than its phase 1"
                    // If no metric config, it's always valid (threshold 0)
                    let isHighEffort = true;
                    if (threshold > 0) {
                        isHighEffort = dayValue >= threshold;
                    }

                    if (isHighEffort) {
                        validDays.add(entry.date);
                    } else {
                        // Low Effort - Attempt Mercy
                        // Check if task allows mercy
                        if (!metricConfig?.noMercy) {
                            if (mercyUsed < 2) {
                                mercyUsed++;
                                validDays.add(entry.date); // Saved by mercy
                            }
                        }
                        // Else: Failed, do not add to validDays
                    }
                });
            });

            return validDays;
        };
        // -------------------------

        const today = anchorDateStr ? new Date(anchorDateStr) : new Date();
        const todayStr = today.toISOString().split('T')[0];

        let baseStreak = 0;
        let checkDate = new Date(today);

        // State for optimization
        let currentMonthKey = '';
        let validDaysCache = new Set<string>();

        const hasValidRecord = (dateStr: string) => {
            const d = new Date(dateStr);
            const monthKey = `${d.getFullYear()}-${d.getMonth()}`; // e.g. "2024-5"

            // Refresh cache if moving to new month
            if (monthKey !== currentMonthKey) {
                validDaysCache = analyzeMonthValidity(monthKey, filterTaskId);
                currentMonthKey = monthKey;
            }

            return validDaysCache.has(dateStr);
        };

        if (anchorDateStr) {
            if (hasValidRecord(todayStr)) {
                baseStreak = 1;
            }
            const backDate = new Date(checkDate);
            backDate.setDate(backDate.getDate() - 1);
            while (true) {
                const dStr = backDate.toISOString().split('T')[0];
                if (hasValidRecord(dStr)) {
                    baseStreak++;
                    backDate.setDate(backDate.getDate() - 1);
                } else {
                    break;
                }
            }
            return baseStreak;
        }

        if (!hasValidRecord(todayStr)) {
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toISOString().split('T')[0];
            if (hasValidRecord(yesterdayStr)) {
                checkDate = yesterday;
            } else {
                return 0;
            }
        }

        const backDate = new Date(checkDate);
        while (true) {
            const dStr = backDate.toISOString().split('T')[0];
            if (hasValidRecord(dStr)) {
                baseStreak++;
                backDate.setDate(backDate.getDate() - 1);
            } else {
                break;
            }
        }
        return baseStreak;
    };

    const getStreakForDate = (date: string, taskId: string | null = null) => {
        return calculateStreak(records, taskId, date);
    };

    const calculateStrength = (streakDays: number, currentRecords: RecordsMap, filterTaskId: string | null = null) => {
        if (streakDays === 0) return 0;
        let strength = 0;
        let count = 0;
        const today = new Date();

        // Simple logic for now, could be enhanced with mercy awareness but strength is 'bonus'
        const backDate = new Date(today);
        if (!currentRecords[today.toISOString().split('T')[0]]) {
            backDate.setDate(backDate.getDate() - 1);
        }

        while (count < streakDays) {
            const dStr = backDate.toISOString().split('T')[0];
            const recs = currentRecords[dStr] || [];
            // Filter
            const dayRecs = filterTaskId ? recs.filter(r => r.taskId === filterTaskId) : recs;

            dayRecs.forEach(r => {
                const i = r.intensity || 0;
                let w = 0.5;
                if (i >= 2) w = 1.0;
                if (i >= 3) w = 1.5;
                if (i >= 4) w = 2.0;
                // Add value bonus?
                strength += w;
            });
            count++;
            backDate.setDate(backDate.getDate() - 1);
        }
        return strength;
    };

    const getStreakTier = (streak: number): StreakTier => {
        if (streak >= 15) return 'committed';
        if (streak >= 4) return 'habit';
        return 'spark';
    };

    const calculateConsistency = (currentRecords: RecordsMap) => {
        const today = new Date();
        let activeDays = 0;
        const totalDays = 30;

        // Memoize validity to avoid recalculating heavy logic 30 times?
        // Actually we can just call the helper for each month involved (usually 1 or 2 months)

        const processedMonths = new Set<string>();
        const validDaysMap = new Set<string>();

        const getValidity = (date: Date) => {
            const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
            if (!processedMonths.has(monthKey)) {
                // Reuse calculateStreak's logic or extract it?
                // Actually we can just call the helper for each month involved (usually 1 or 2 months)

                const validInMonth = new Set<string>();
                const [yearStr, monthStr] = monthKey.split('-');
                const year = parseInt(yearStr);
                const month = parseInt(monthStr);

                tasks.forEach(task => { // Check ALL tasks for consistency
                    const metricConfig = task.metricConfig;
                    const phase1 = metricConfig?.phases?.[0];
                    const threshold = phase1?.threshold || 0;

                    // eslint-disable-next-line @typescript-eslint/no-unused-vars
                    const monthlyRecords = Object.entries(currentRecords).filter(([date, _]) => {
                        const d = new Date(date);
                        return d.getFullYear() === year && d.getMonth() === month;
                    }).map(([date, recs]) => ({
                        date,
                        records: recs.filter(r => r.taskId === task.id)
                    })).filter(entry => entry.records.length > 0);

                    monthlyRecords.sort((a, b) => a.date.localeCompare(b.date));

                    let mercyUsed = 0;
                    monthlyRecords.forEach(entry => {
                        const dayValue = entry.records.reduce((sum, r) => sum + (r.value || 0), 0);
                        let isHighEffort = true;
                        if (threshold > 0) isHighEffort = dayValue >= threshold;

                        if (isHighEffort) {
                            validInMonth.add(entry.date);
                        } else {
                            if (!task.metricConfig?.noMercy) {
                                if (mercyUsed < 2) {
                                    mercyUsed++;
                                    validInMonth.add(entry.date);
                                }
                            }
                        }
                    });
                });
                // ------------------------------------------------

                validInMonth.forEach(d => validDaysMap.add(d));
                processedMonths.add(monthKey);
            }
            return validDaysMap.has(date.toISOString().split('T')[0]);
        };

        for (let i = 0; i < totalDays; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            if (getValidity(d)) {
                activeDays++;
            }
        }
        return Math.round((activeDays / totalDays) * 100);
    };

    useEffect(() => {
        if (!isLoaded) return;
        const newStreak = calculateStreak(records, activeFilterTaskId);
        setCurrentStreak(newStreak);
        setStreakTier(getStreakTier(newStreak));
        setStreakStrength(calculateStrength(newStreak, records, activeFilterTaskId));
        setConsistencyScore(calculateConsistency(records));
        if (newStreak > longestStreak) setLongestStreak(newStreak);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [records, isLoaded, activeFilterTaskId]);

    // --- ACTIONS ---
    const addTask = async (name: string, color: string, metricConfig?: MetricConfig) => {
        const cleanName = name.trim();
        if (!cleanName) return;

        if (tasks.some(t => !t.isArchived && t.name.trim().toLowerCase() === cleanName.toLowerCase())) {
            return;
        }

        const newTask: Task = { id: crypto.randomUUID(), name: cleanName, color, isArchived: false, metricConfig };
        setTasks((prev) => {
            if (prev.some(t => !t.isArchived && t.name.trim().toLowerCase() === cleanName.toLowerCase())) return prev;
            return [...prev, newTask];
        });
        if (user) {
            await supabase.from('tasks').insert({
                id: newTask.id, user_id: user.id, name: cleanName, color, metric_config: metricConfig, is_archived: false
            });
        }
    };

    const updateTask = async (taskId: string, updates: Partial<Task>) => {
        setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...updates } : t));
        if (user) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const dbUpdates: any = {};
            if (updates.name) dbUpdates.name = updates.name;
            if (updates.color) dbUpdates.color = updates.color;
            if (updates.isArchived !== undefined) dbUpdates.is_archived = updates.isArchived;
            await supabase.from('tasks').update(dbUpdates).eq('id', taskId);
        }
    };

    const deleteTask = async (taskId: string) => {
        setTasks(prev => prev.filter(t => t.id !== taskId));
        setRecords(prev => {
            const newRecords = { ...prev };
            Object.keys(newRecords).forEach(date => {
                newRecords[date] = newRecords[date].filter(r => r.taskId !== taskId);
                if (newRecords[date].length === 0) delete newRecords[date];
            });
            return newRecords;
        });
        if (user) await supabase.from('tasks').delete().eq('id', taskId);
    };

    const toggleTaskArchive = async (taskId: string) => {
        const task = tasks.find(t => t.id === taskId);
        if (task) updateTask(taskId, { isArchived: !task.isArchived });
    };

    const addRecord = async (date: string, taskId: string, intensity: number | null, value?: number, silent: boolean = false) => {
        const timestamp = new Date().toISOString();
        const newRecord: Record = { taskId, intensity, value, timestamp };

        let mercyStatus = { valid: true, mercyUsed: false, mercyRemaining: 2 };

        // --- Mercy Check Logic (Prediction) ---
        const task = tasks.find(t => t.id === taskId);
        if (task && task.metricConfig) {
            const phase1 = task.metricConfig.phases?.[0];
            const threshold = phase1?.threshold || 0;

            // Check if this specific record is "Low Effort"
            const isLowEffort = threshold > 0 && (value || 0) < threshold;

            if (isLowEffort) {
                // Check if mercy is allowed
                if (task.metricConfig?.noMercy) {
                    mercyStatus = { valid: false, mercyUsed: false, mercyRemaining: 0 };
                } else {
                    // Count existing Low Effort days this month
                    const d = new Date(date);
                    const year = d.getFullYear();
                    const month = d.getMonth();

                    // eslint-disable-next-line @typescript-eslint/no-unused-vars
                    const monthlyRecords = Object.entries(records).filter(([rDate, _]) => {
                        const rd = new Date(rDate);
                        return rd.getFullYear() === year && rd.getMonth() === month && rDate !== date;
                    // eslint-disable-next-line @typescript-eslint/no-unused-vars
                    }).flatMap(([_, recs]) => recs.filter(r => r.taskId === taskId));

                    let mercyUsedCount = 0;
                    // eslint-disable-next-line @typescript-eslint/no-unused-vars
                    const evaluatedDates = new Set<string>();

                    // Let's use the records state. We can group by date.
                    const monthDates = Object.keys(records).filter(k => {
                        const kd = new Date(k);
                        return kd.getFullYear() === year && kd.getMonth() === month;
                    });

                    monthDates.forEach(dKey => {
                        if (dKey === date) return; // Ignore current day being updated
                        const dayRecs = records[dKey].filter(r => r.taskId === taskId);
                        if (dayRecs.length === 0) return;

                        const dayTotal = dayRecs.reduce((sum, r) => sum + (r.value || 0), 0);
                        if (dayTotal < threshold) {
                            mercyUsedCount++;
                        }
                    });

                    if (mercyUsedCount >= 2) {
                        mercyStatus = { valid: false, mercyUsed: false, mercyRemaining: 0 };
                    } else {
                        mercyStatus = { valid: true, mercyUsed: true, mercyRemaining: 2 - (mercyUsedCount + 1) };
                    }
                }
            }
        }
        // --------------------------------------

        const existingRecord = records[date]?.find(r => r.taskId === taskId);
        if (!existingRecord && !silent) {
            updateNoxBalance(3);
        }

        setRecords((prev) => {
            const dayRecords = prev[date] || [];
            if (!silent) setLastCompletion({ date, taskId });
            const filteredRecords = dayRecords.filter(r => r.taskId !== taskId);
            return { ...prev, [date]: [...filteredRecords, newRecord] };
        });

        if (user) {
            await supabase.from('records').delete().match({ task_id: taskId, date });
            await supabase.from('records').insert({
                user_id: user.id, task_id: taskId, date, intensity, value, timestamp
            });

            // Increment Activity Points
            const pointsToAdd = intensity ? (intensity + 1) * 10 : 10;
            const { data: profile } = await supabase.from('profiles').select('activity_points').eq('id', user.id).single();
            if (profile) {
                await supabase.from('profiles').update({
                    activity_points: (profile.activity_points || 0) + pointsToAdd
                }).eq('id', user.id);
            }
        }

        return mercyStatus;
    };

    const deleteRecord = async (date: string, taskId: string) => {
        const existingRecord = records[date]?.find(r => r.taskId === taskId);
        if (existingRecord) {
            updateNoxBalance(-3);
        }

        setRecords((prev) => {
            const dayRecords = prev[date] || [];
            const filteredRecords = dayRecords.filter(r => r.taskId !== taskId);
            if (filteredRecords.length === 0) {
                const newRecords = { ...prev };
                delete newRecords[date];
                return newRecords;
            }
            return { ...prev, [date]: filteredRecords };
        });
        if (user) await supabase.from('records').delete().match({ task_id: taskId, date });
    };

    const getRecordsForDate = (date: string) => records[date] || [];

    const commitPacts = (nextPacts: PactsMap) => {
        pactsRef.current = nextPacts;
        setPacts(nextPacts);
        if (typeof window !== 'undefined') {
            const suffix = user ? `-${user.id}` : '';
            writeJsonStorage(`diogenes-pacts${suffix}`, nextPacts);
        }
    };

    const addPact = async (text: string, date: string, subTasks?: string[]) => {
        const cleanText = text.trim();
        if (!cleanText) return;

        const currentDayPacts = pactsRef.current[date] || [];
        if (currentDayPacts.some(p => p.text.trim().toLowerCase() === cleanText.toLowerCase())) {
            return;
        }

        const createdAt = new Date().toISOString();
        const formattedSubTasks: PactSubTask[] = (subTasks || [])
            .map(st => ({ id: crypto.randomUUID(), text: st.trim(), isCompleted: false }))
            .filter(st => st.text.length > 0);

        const newPact: Pact = {
            id: crypto.randomUUID(),
            text: cleanText,
            isCompleted: false,
            createdAt,
            subTasks: formattedSubTasks
        };

        const nextPacts: PactsMap = {
            ...pactsRef.current,
            [date]: [...currentDayPacts, newPact]
        };
        commitPacts(nextPacts);

        if (user) {
            if (formattedSubTasks.length > 0) {
                saveLocalSubTasks(user.id, newPact.id, formattedSubTasks);
            }
            addPendingPact(user.id, { pact: newPact, date });
            const { error } = await insertPactToSupabase(supabase, user.id, newPact, date);
            if (!error) {
                removePendingPact(user.id, newPact.id);
            } else {
                console.error("Error inserting pact to Supabase (kept in local pending queue):", error);
            }
        }
    };

    const togglePact = async (id: string, date: string) => {
        const dayPacts = pactsRef.current[date] || [];
        const target = dayPacts.find(p => p.id === id);
        if (!target) return;

        const newState = !target.isCompleted;
        const updated = dayPacts.map(p => (p.id === id ? { ...p, isCompleted: newState } : p));
        commitPacts({ ...pactsRef.current, [date]: updated });

        updateNoxBalance(newState ? 2 : -2);

        if (user) {
            const { error } = await updatePactInSupabase(supabase, id, { is_completed: newState });
            if (error) console.error("Error toggling pact in Supabase:", error);
        }
    };

    const deletePact = async (id: string, date: string) => {
        const dayPacts = pactsRef.current[date] || [];
        const pactToDelete = dayPacts.find(p => p.id === id);
        if (pactToDelete?.isCompleted) {
            updateNoxBalance(-2);
        }

        commitPacts({ ...pactsRef.current, [date]: dayPacts.filter(p => p.id !== id) });

        if (user) {
            removePendingPact(user.id, id);
            removeLocalSubTasks(user.id, id);
            const { error } = await supabase.from('pacts').delete().eq('id', id);
            if (error) {
                console.error("Error deleting pact from Supabase:", error);
                addPendingDeletePact(user.id, id);
            } else {
                removePendingDeletePact(user.id, id);
            }
        }
    };

    const shiftPact = async (id: string, currentDate: string) => {
        const currentDayPacts = pactsRef.current[currentDate] || [];
        const pactToShift = currentDayPacts.find(p => p.id === id);

        if (!pactToShift) return;
        if ((pactToShift.shiftedCount || 0) >= 1) return; // Limit 1 shift

        const nextDateObj = new Date(currentDate);
        nextDateObj.setDate(nextDateObj.getDate() + 1);
        const nextDate = nextDateObj.toISOString().split('T')[0];

        const newCurrentDayPacts = currentDayPacts.filter(p => p.id !== id);
        const nextDayPacts = pactsRef.current[nextDate] || [];
        const nextShiftedCount = (pactToShift.shiftedCount || 0) + 1;
        const updatedPact: Pact = {
            ...pactToShift,
            shiftedCount: nextShiftedCount,
            isCompleted: false
        };

        commitPacts({
            ...pactsRef.current,
            [currentDate]: newCurrentDayPacts,
            [nextDate]: [...nextDayPacts, updatedPact]
        });

        if (user) {
            const { error } = await updatePactInSupabase(supabase, id, {
                date: nextDate,
                shifted_count: nextShiftedCount,
                is_completed: false
            });
            if (error) console.error("Error shifting pact in Supabase:", error);
        }
    };

    const addPactSubTask = async (pactId: string, date: string, text: string) => {
        const cleanText = text.trim();
        if (!cleanText) return;

        const dayPacts = pactsRef.current[date] || [];
        const target = dayPacts.find(p => p.id === pactId);
        if (!target) return;

        const currentSubs = target.subTasks || [];
        if (currentSubs.some(s => s.text.trim().toLowerCase() === cleanText.toLowerCase())) return;

        const newSub: PactSubTask = { id: crypto.randomUUID(), text: cleanText, isCompleted: false };
        const updatedSubTasks = [...currentSubs, newSub];

        const updated = dayPacts.map(p => (p.id === pactId ? { ...p, subTasks: updatedSubTasks } : p));
        commitPacts({ ...pactsRef.current, [date]: updated });

        if (user) {
            saveLocalSubTasks(user.id, pactId, updatedSubTasks);
            await updatePactInSupabase(supabase, pactId, { sub_tasks: updatedSubTasks });
        }
    };

    const togglePactSubTask = async (pactId: string, date: string, subTaskId: string) => {
        const dayPacts = pactsRef.current[date] || [];
        const target = dayPacts.find(p => p.id === pactId);
        if (!target) return;

        const currentSubs = target.subTasks || [];
        const updatedSubTasks = currentSubs.map(s =>
            s.id === subTaskId ? { ...s, isCompleted: !s.isCompleted } : s
        );
        const allDone = updatedSubTasks.length > 0 && updatedSubTasks.every(s => s.isCompleted);
        const newParentCompleted = allDone ? true : target.isCompleted;

        const updated = dayPacts.map(p =>
            p.id === pactId ? { ...p, subTasks: updatedSubTasks, isCompleted: newParentCompleted } : p
        );
        commitPacts({ ...pactsRef.current, [date]: updated });

        if (user) {
            saveLocalSubTasks(user.id, pactId, updatedSubTasks);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const dbUpdates: any = { sub_tasks: updatedSubTasks, is_completed: newParentCompleted };
            await updatePactInSupabase(supabase, pactId, dbUpdates);
        }
    };

    const deletePactSubTask = async (pactId: string, date: string, subTaskId: string) => {
        const dayPacts = pactsRef.current[date] || [];
        const target = dayPacts.find(p => p.id === pactId);
        if (!target) return;

        const updatedSubTasks = (target.subTasks || []).filter(s => s.id !== subTaskId);
        const updated = dayPacts.map(p => (p.id === pactId ? { ...p, subTasks: updatedSubTasks } : p));
        commitPacts({ ...pactsRef.current, [date]: updated });

        if (user) {
            saveLocalSubTasks(user.id, pactId, updatedSubTasks);
            await updatePactInSupabase(supabase, pactId, { sub_tasks: updatedSubTasks });
        }
    };

    const updatePactText = async (id: string, date: string, newText: string) => {
        const cleanText = newText.trim();
        if (!cleanText) return;
        const dayPacts = pactsRef.current[date] || [];
        const updated = dayPacts.map(p => (p.id === id ? { ...p, text: cleanText } : p));
        commitPacts({ ...pactsRef.current, [date]: updated });
        if (user) await updatePactInSupabase(supabase, id, { text: cleanText });
    };

    const updatePactSubTaskText = async (pactId: string, date: string, subTaskId: string, newText: string) => {
        const cleanText = newText.trim();
        if (!cleanText) return;
        const dayPacts = pactsRef.current[date] || [];
        const target = dayPacts.find(p => p.id === pactId);
        if (!target) return;

        const updatedSubTasks = (target.subTasks || []).map(s =>
            s.id === subTaskId ? { ...s, text: cleanText } : s
        );
        const updated = dayPacts.map(p => (p.id === pactId ? { ...p, subTasks: updatedSubTasks } : p));
        commitPacts({ ...pactsRef.current, [date]: updated });

        if (user) {
            saveLocalSubTasks(user.id, pactId, updatedSubTasks);
            await updatePactInSupabase(supabase, pactId, { sub_tasks: updatedSubTasks });
        }
    };

    const addDailyPact = async (text: string) => {
        const cleanText = text.trim();
        if (!cleanText) return;

        if (dailyPacts.some(dp => dp.text.trim().toLowerCase() === cleanText.toLowerCase())) {
            return;
        }

        const createdAt = new Date().toISOString();
        const newDaily = { id: crypto.randomUUID(), text: cleanText, createdAt };
        setDailyPacts(prev => {
            if (prev.some(dp => dp.text.trim().toLowerCase() === cleanText.toLowerCase())) return prev;
            return [...prev, newDaily];
        });
        if (user) {
            await supabase.from('daily_pacts').insert({
                id: newDaily.id,
                user_id: user.id,
                text: cleanText,
                created_at: createdAt
            });
        }
    };

    const deleteDailyPact = async (idOrText: string) => {
        const cleanTarget = idOrText.trim().toLowerCase();
        const targetPact = dailyPacts.find(dp => dp.id === idOrText || dp.text.trim().toLowerCase() === cleanTarget);
        const targetId = targetPact?.id;
        const targetText = targetPact?.text || idOrText;

        setDailyPacts(prev => prev.filter(dp => dp.id !== idOrText && dp.id !== targetId && dp.text.trim().toLowerCase() !== cleanTarget));

        if (user) {
            if (targetId) {
                await supabase.from('daily_pacts').delete().eq('id', targetId);
            }
            if (targetText) {
                await supabase.from('daily_pacts').delete().ilike('text', targetText.trim());
            }
        }
    };

    const addNote = async (title?: string, content?: string) => {
        const newNote: Note = {
            id: crypto.randomUUID(),
            title: title || 'Untitled Note',
            content: content || '',
            updatedAt: new Date().toISOString()
        };
        setNotes(prev => [newNote, ...prev]);
        if (user) {
            await supabase.from('notes').insert({
                id: newNote.id, user_id: user.id, title: newNote.title, content: newNote.content, updated_at: newNote.updatedAt
            });
        }
        return newNote;
    };

    const updateNote = async (id: string, updates: Partial<Note>) => {
        const now = new Date().toISOString();
        setNotes(prev => prev.map(n => n.id === id ? { ...n, ...updates, updatedAt: now } : n));
        if (user) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const dbUpdates: any = { updated_at: now };
            if (updates.title !== undefined) dbUpdates.title = updates.title;
            if (updates.content !== undefined) dbUpdates.content = updates.content;
            await supabase.from('notes').update(dbUpdates).eq('id', id);
        }
    };

    const deleteNote = async (id: string) => {
        setNotes(prev => prev.filter(n => n.id !== id));
        if (user) await supabase.from('notes').delete().eq('id', id);
    };

    const updateBirthDate = async (date: string | null) => {
        setBirthDate(date);
        if (user && date) await supabase.from('user_settings').upsert({ user_id: user.id, birth_date: date });
    };

    const toggleStatsCard = async () => {
        const newValue = !showStatsCard;
        setShowStatsCard(newValue);
        const suffix = user ? `-${user.id}` : '';
        localStorage.setItem(`diogenes-show-stats${suffix}`, JSON.stringify(newValue));
        if (user) await supabase.from('user_settings').upsert({ user_id: user.id, show_stats_card: newValue });
    };

    const setTheme = async (newTheme: string) => {
        setThemeState(newTheme);
        if (user) await supabase.from('user_settings').upsert({ user_id: user.id, theme: newTheme });
    };

    const setLanguage = async (newLang: string) => {
        setLanguageState(newLang);
        if (user) await supabase.from('user_settings').upsert({ user_id: user.id, language: newLang });
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const restoreData = (data: any): boolean => {
        try {
            if (!data.habits || !Array.isArray(data.habits)) throw new Error("Invalid format: habits");
            if (!data.records) throw new Error("Invalid format: records");
            setTasks(data.habits);
            setRecords(data.records);
            commitPacts(data.pacts || {});
            setNotes(data.notes || []);
            return true;
        } catch (e) {
            console.error("Resurrection failed:", e);
            return false;
        }
    };

    const getBrokenVows = (currentVows: Vow[]) => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        const todayStr = new Date().toISOString().split('T')[0];
        const brokenVows: Vow[] = [];

        currentVows.forEach(v => {
            if (v.status !== 'active') return;
            if (v.startDate && v.startDate.startsWith(todayStr)) return;
            // Only check vows created within the last 7 days (Weekly Vows)
            const startDate = v.startDate ? new Date(v.startDate) : new Date();
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

            if (startDate < sevenDaysAgo) return; // Expired vows cannot be broken

            const lastDate = v.lastCompletedDate;
            if (lastDate !== yesterdayStr && lastDate !== todayStr) {
                brokenVows.push(v);
            }
        });
        return brokenVows;
    };

    const breakVow = async (id: string) => {
        const brokenOn = new Date().toISOString();
        setVows(prev => prev.map(v => v.id === id ? { ...v, status: 'broken', brokenOn } : v));

        if (user) {
            await supabase.from('vows').update({ status: 'broken', broken_on: brokenOn }).eq('id', id);

            // Apply Exile
            const exiledUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
            setIsExiled(true);
            setExiledUntil(exiledUntil);
            await supabase.from('user_settings').update({ is_exiled: true, exiled_until: exiledUntil }).eq('user_id', user.id);
        }
    };

    const restoreVowStreak = async (id: string) => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];

        setVows(prev => prev.map(v => {
            if (v.id === id) {
                const newStreak = (v.currentStreak || 0) + 1;
                return {
                    ...v,
                    currentStreak: newStreak,
                    maxStreak: Math.max(v.maxStreak || 0, newStreak),
                    lastCompletedDate: yesterdayStr
                };
            }
            return v;
        }));

        if (user) {
            const vow = vows.find(v => v.id === id);
            // We need to fetch the fresh vow or rely on local state?
            // Local state inside setVows is safest but here we are outside.
            // Let's assume the previous state was correct before the update.
            // Actually, best to just calculate based on known logic:
            // logic: we are marking it as done yesterday.
            // Streak + 1.

            // Fetch current to be safe? Or just use strict increment?
            // "vow" here might be stale if we just setVows? No, it captures current render `vows`.
            const currentStreak = (vow?.currentStreak || 0) + 1;
            const maxStreak = Math.max(vow?.maxStreak || 0, currentStreak);

            await supabase.from('vows').update({
                last_completed_date: yesterdayStr,
                current_streak: currentStreak,
                max_streak: maxStreak
            }).eq('id', id);
        }
    };

    const redeemExile = async () => {
        setIsExiled(false);
        setExiledUntil(null);
        if (user) await supabase.from('user_settings').update({ is_exiled: false, exiled_until: null }).eq('user_id', user.id);
    };

    const setFaction = async (factionId: string) => {
        const faction = factions.find(f => f.id === factionId);
        if (faction) {
            console.log("Pledging to house:", faction.name, factionId);
            setCurrentFaction(faction);

            // Apply theme immediately
            const root = document.documentElement;
            root.style.setProperty('--accent', faction.primaryColor);
            root.style.setProperty('--accent-glow', `${faction.primaryColor}60`);

            if (user) {
                // Only attempt DB update if factionId is a valid UUID
                const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(factionId);

                if (isUUID) {
                    const { error } = await supabase.from('profiles').update({ faction_id: factionId }).eq('id', user.id);
                    if (error) {
                        console.error("Error updating faction in DB:", error.message, error.details);
                    }
                } else {
                    console.warn("Skipping DB update: factionId is not a UUID. Please ensure factions are seeded correctly.");
                    // We might want to try finding the UUID by name if we have a match
                    const dbFactions = (await supabase.from('factions').select('*')).data;
                    const dbMatch = dbFactions?.find(f => f.name === faction.name);
                    if (dbMatch) {
                        const { error } = await supabase.from('profiles').update({ faction_id: dbMatch.id }).eq('id', user.id);
                        if (error) console.error("Error updating faction in DB (fallback by name):", error.message);
                    }
                }
            }
            const suffix = user ? `-${user.id}` : '';
            localStorage.setItem(`diogenes-current-faction${suffix}`, JSON.stringify(faction));
        }
    };

    const addInvestment = async (amount: string, goal: string, deadline: string) => {
        if (!user) return;
        const newInvestment: Investment = {
            id: crypto.randomUUID(), userId: user.id, amount, goal, deadline, status: 'pending', createdAt: new Date().toISOString()
        };
        setInvestments(prev => [newInvestment, ...prev]);
        await supabase.from('investments').insert({
            id: newInvestment.id, user_id: user.id, amount, goal, deadline, status: 'pending'
        });
    };

    const completeInvestment = async (id: string, success: boolean) => {
        const status = success ? 'completed' : 'failed';
        const now = new Date().toISOString();
        setInvestments(prev => prev.map(inv => inv.id === id ? { ...inv, status, completedAt: now } : inv));
        if (user) await supabase.from('investments').update({ status, completed_at: now }).eq('id', id);
    };

    const completeOnboarding = async (dateOfBirth: string, gender: 'male' | 'female' | 'other') => {
        if (!user) {
            console.error('No user found for onboarding');
            return;
        }

        console.log('Completing onboarding for user:', user.id, { dateOfBirth, gender });

        const { data, error } = await supabase
            .from('profiles')
            .update({
                date_of_birth: dateOfBirth,
                gender: gender,
                onboarding_completed: true
            })
            .eq('id', user.id)
            .select();

        if (error) {
            console.error('Error completing onboarding:', error);
            throw error;
        }

        console.log('Onboarding saved successfully:', data);

        // Update local state
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        setProfile((prev: any) => ({
            ...prev,
            date_of_birth: dateOfBirth,
            gender: gender,
            onboarding_completed: true
        }));
        setOnboardingCompleted(true);
        setBirthDate(dateOfBirth);
    };

    const addVow = async (text: string) => {
        const newVow: Vow = {
            id: crypto.randomUUID(), text, status: 'active', currentStreak: 0, maxStreak: 0, startDate: new Date().toISOString()
        };
        setVows(prev => [...prev, newVow]);
        if (user) {
            await supabase.from('vows').insert({
                id: newVow.id, user_id: user.id, text, status: 'active', current_streak: 0, max_streak: 0, start_date: newVow.startDate
            });
        }
    };

    const extendVow = async (id: string) => {
        const now = new Date().toISOString();
        setVows(prev => prev.map(v => v.id === id ? { ...v, startDate: now } : v));
        if (user) {
            await supabase.from('vows').update({ start_date: now }).eq('id', id);
        }
    };



    const toggleMementoViewMode = () => {
        setMementoViewMode(prev => {
            const next = prev === 'life' ? 'year' : 'life';
            const suffix = user ? `-${user.id}` : '';
            localStorage.setItem(`diogenes-memento-mode${suffix}`, next);
            return next;
        });
    };

    const completeVowDaily = async (id: string) => {
        const today = new Date().toISOString().split('T')[0];
        setVows(prev => prev.map(v => {
            if (v.id === id) {
                if (v.lastCompletedDate === today) return v;
                const newStreak = (v.currentStreak || 0) + 1;
                return { ...v, currentStreak: newStreak, maxStreak: Math.max(v.maxStreak || 0, newStreak), lastCompletedDate: today };
            }
            return v;
        }));
        if (user) {
            const vow = vows.find(v => v.id === id);
            const currentStreak = (vow?.currentStreak || 0) + 1;
            const maxStreak = Math.max(vow?.maxStreak || 0, currentStreak);
            await supabase.from('vows').update({ last_completed_date: today, current_streak: currentStreak, max_streak: maxStreak }).eq('id', id);
        }
    };

    const analyzePatterns = (taskId: string): string[] => {
        const warnings: string[] = [];
        const taskRecords = Object.entries(records)
            .flatMap(([date, recs]) => recs.filter(r => r.taskId === taskId).map(r => ({ ...r, date })))
            .sort((a, b) => b.date.localeCompare(a.date));
        if (taskRecords.length < 5) return [];
        const recent = taskRecords.slice(0, 5);
        if (recent.every(r => (r.intensity || 0) <= 1)) warnings.push("Bottom Feeder: You're maintaining the streak, not the habit.");
        if (recent.every(r => r.timestamp && new Date(r.timestamp).getHours() >= 22)) warnings.push("Night Owl: You always do this tired.");
        return warnings;
    };

    const getAdaptiveSuggestion = (taskId: string): string | null => {
        const task = tasks.find(t => t.id === taskId);
        if (!task || !task.metricConfig) return null;
        const taskRecords = Object.entries(records).flatMap(([date, recs]) => recs.filter(r => r.taskId === taskId && r.value !== undefined).map(r => ({ ...r, date }))).sort((a, b) => b.date.localeCompare(a.date));
        if (taskRecords.length < 5) return null;
        const sample = taskRecords.slice(0, 10);
        const avg = sample.reduce((acc, r) => acc + (r.value || 0), 0) / sample.length;
        const phase2 = task.metricConfig.phases.find(p => p.intensity === 2);
        if (phase2 && avg >= phase2.threshold * 1.5) return `You usually hit ~${Math.round(avg)}. Want to update Phase 2?`;
        return null;
    };

    const getTaskAnalytics = (taskId: string): TaskAnalytics | null => {
        const task = tasks.find(t => t.id === taskId);
        if (!task) return null;
        const taskRecords = Object.entries(records).flatMap(([date, recs]) => recs.filter(r => r.taskId === taskId && r.value !== undefined).map(r => ({ ...r, date }))).sort((a, b) => b.date.localeCompare(a.date));
        if (taskRecords.length < 5) return null;
        const baselineSample = taskRecords.slice(0, 14);
        const values = baselineSample.map(r => r.value || 0).sort((a, b) => a - b);
        const mid = Math.floor(values.length / 2);
        const medianValue = values.length % 2 !== 0 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
        let honestyScore = 1.0;
        const uniqueValues = new Set(baselineSample.map(r => r.value));
        if (baselineSample.length > 5 && uniqueValues.size === 1) honestyScore -= 0.3;
        const last3 = taskRecords.slice(0, 3);
        const recentAvg = last3.reduce((acc, r) => acc + (r.value || 0), 0) / last3.length;
        let driftStatus: 'stable' | 'drifting' | 'collapsing' = 'stable';
        if (recentAvg < medianValue * 0.6) driftStatus = 'collapsing';
        else if (recentAvg < medianValue * 0.85) driftStatus = 'drifting';
        return {
            baselineValue: medianValue, baselinePhase: 0, baselineTime: 0, predictedRange: [Math.round(medianValue * 0.8), Math.round(medianValue * 1.2)],
            honestyScore, driftStatus, trajectory: driftStatus === 'stable' ? "Compounding." : "Weakening."
        };
    };

    const updateNavPreferences = async (prefs: NavItemKey[]) => {
        setNavPreferences(prefs);
        if (user) {
            await supabase.from('profiles').update({ navigation_preferences: prefs }).eq('id', user.id);
        }
    };

    const checkUnlockables = async () => {
        if (!user) return;

        // Calculate stats
        const allRecords = Object.values(records).flat();
        const totalEntries = allRecords.length;
        // consistencyScore is likely 0 in the provider value in the return statement? 
        // "consistencyScore: 0" was seen in the return. so it might not be a state variable.
        // I need to calculate it or just use 0 for now if not implemented.
        // Actually, looking at the previous file view, `consistencyScore` was passed as `0` in value.
        // So I should define it in the function or read it from somewhere.
        // For now, I will calculate it simply: (currentStreak / (days since start)) * 100? Or just use a placeholder.
        // I'll calculate a simple one: totalEntries / (days since first entry).

        // Let's just define a mock consistency for now if it's missing, or calculate it.
        const consistencyScore = totalEntries > 0 ? Math.min(100, Math.round((currentStreak / (totalEntries + 1)) * 100)) : 0; // Placeholder logic

        console.log("Checking Artifacts:", { currentStreak, totalEntries, unlockedArtifacts, consistencyScore });
        // currentStreak is already in state

        const newUnlocks: string[] = [];

        for (const artifact of ARTIFACTS) {
            if (unlockedArtifacts.includes(artifact.id)) continue;

            let unlocked = false;
            if (artifact.type === 'streak' && currentStreak >= artifact.threshold) unlocked = true;
            if (artifact.type === 'entries' && totalEntries >= artifact.threshold) unlocked = true;
            if (artifact.type === 'consistency' && consistencyScore >= artifact.threshold) unlocked = true;

            if (unlocked) {
                newUnlocks.push(artifact.id);
                // DB Insert
                await supabase.from('user_artifacts').insert({
                    user_id: user.id,
                    artifact_id: artifact.id
                });
            }
        }

        if (newUnlocks.length > 0) {
            setUnlockedArtifacts(prev => [...prev, ...newUnlocks]);
            setUnlockedArtifactsWithDates(prev => [
                ...prev,
                ...newUnlocks.map(id => ({ id, unlocked_at: new Date().toISOString() }))
            ]);
            setNewlyUnlockedArtifacts(prev => [...prev, ...newUnlocks]);
            console.log("Unlocked Artifacts:", newUnlocks);
        }
    };

    const equipArtifact = async (artifactId: string) => {
        if (!unlockedArtifacts.includes(artifactId)) return;
        setDisplayedArtifactId(artifactId);
        if (user) {
            await supabase.from('profiles').update({ displayed_artifact_id: artifactId }).eq('id', user.id);
        }
    };

    // Load Artifacts on Init
    useEffect(() => {
        if (!user) return;
        const loadArtifacts = async () => {
            const { data } = await supabase.from('user_artifacts').select('artifact_id, unlocked_at');
            if (data) {
                setUnlockedArtifacts(data.map(d => d.artifact_id));
                setUnlockedArtifactsWithDates(data.map(d => ({
                    id: d.artifact_id,
                    unlocked_at: d.unlocked_at
                })));
            }

            const { data: profile } = await supabase.from('profiles').select('displayed_artifact_id').eq('id', user.id).single();
            if (profile) setDisplayedArtifactId(profile.displayed_artifact_id);
        };
        loadArtifacts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    // Check unlocks when relevant stats change
    useEffect(() => {
        if (isLoaded && user) {
            checkUnlockables();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentStreak, records, isLoaded, user]);

    const [newlyUnlockedArtifacts, setNewlyUnlockedArtifacts] = useState<string[]>([]);
    const clearNewlyUnlocked = () => setNewlyUnlockedArtifacts([]);



    const setProfileStreakMode = async (mode: 'pinned' | 'combined') => {
        setProfileStreakModeState(mode);
        if (user) {
            await supabase.from('user_settings').upsert({ user_id: user.id, profile_streak_mode: mode });
        } else {
            localStorage.setItem('diogenes-profile-streak-mode', mode);
        }
    };

    const calculateAverageStreak = () => {
        const activeTasks = tasks.filter(t => !t.isArchived);
        if (activeTasks.length === 0) return 0;
        const totalStreak = activeTasks.reduce((acc, t) => acc + calculateStreak(records, t.id), 0);
        return Math.round(totalStreak / activeTasks.length);
    };

    const setDefaultFilterTask = async (taskId: string | null) => {
        // Find if valid
        if (taskId && !tasks.find(t => t.id === taskId)) return;

        // If we are setting a default, we probably want to view it now too
        if (taskId) setActiveFilterTaskId(taskId);

        if (user) {
            await supabase.from('user_settings').upsert({
                user_id: user.id,
                default_filter_task_id: taskId
            });
            // Update local state implicitly via init or just assume success if we want tracking
            // Use initData pattern or simple state? 
            // We need a state for defaultFilterTaskId to update UI immediately
            setDefaultFilterTaskIdState(taskId);
        } else {
            localStorage.setItem('diogenes-default-filter', taskId || '');
            setDefaultFilterTaskIdState(taskId);
        }
    };

    const hasAchievementToday = useMemo(() => {
        const todayStr = format(new Date(), 'yyyy-MM-dd');
        
        // 1. Check if any artifact was unlocked today
        const hasArtifactToday = unlockedArtifactsWithDates.some(art => {
            if (!art.unlocked_at) return false;
            try {
                const dateLocal = format(new Date(art.unlocked_at), 'yyyy-MM-dd');
                return dateLocal === todayStr;
            } catch (e) {
                console.error("Error parsing unlocked_at date:", e);
                return false;
            }
        });

        if (hasArtifactToday) return true;

        // 2. Check if any bucket list item was completed today
        const hasCompletedBucketToday = lifeEvents.some(event => {
            if (event.type !== 'BUCKET_LIFE' && event.type !== 'BUCKET_YEAR') return false;
            const desc = event.description || '';
            const match = desc.match(/\[DONE:(\d{4}-\d{2}-\d{2})\]/);
            return match ? match[1] === todayStr : false;
        });

        return hasCompletedBucketToday;
    }, [unlockedArtifactsWithDates, lifeEvents]);

    return (
        <UserDataContext.Provider value={{
            tasks, records, addTask, updateTask, deleteTask, toggleTaskArchive, addRecord, deleteRecord, getRecordsForDate, activeFilterTaskId, setActiveFilterTaskId,
            consistencyScore, currentStreak, longestStreak, streakStatus, streakTier, streakStrength, rebuildMode, analyzePatterns, getAdaptiveSuggestion, getTaskAnalytics,
            lastCompletion, setLastCompletion, getStreakForDate, showLossModal, setShowLossModal, pacts, addPact, togglePact, deletePact, shiftPact, updatePactText, addPactSubTask, togglePactSubTask, deletePactSubTask, updatePactSubTaskText, dailyPacts, addDailyPact, deleteDailyPact, notes, addNote, updateNote, deleteNote,
            restoreData, syncCloudData, birthDate, setBirthDate: updateBirthDate, showStatsCard, toggleStatsCard, theme, setTheme, language, setLanguage, user, lifeEvents, addLifeEvent, updateLifeEvent, deleteLifeEvent,
            debts, addDebt, payDebt, vows, addVow, completeVowDaily, extendVow, isExiled, exiledUntil, redeemExile, factions, currentFaction, setFaction, investments, addInvestment, completeInvestment,
            navPreferences, updateNavPreferences, ALL_NAV_ITEMS, profile, setProfile, onboardingCompleted, completeOnboarding, mementoViewMode, toggleMementoViewMode,
            breakVow, restoreVowStreak, getBrokenVows,
            unlockedArtifacts, displayedArtifactId, equipArtifact, checkUnlockables,
            defaultFilterTaskId, setDefaultFilterTask,
            newlyUnlockedArtifacts, clearNewlyUnlocked,
            profileStreakMode, setProfileStreakMode, calculateAverageStreak,
            isLoaded,
            hasAchievementToday,
            noxBalance,
            updateNoxBalance,
            payDebtAmount
        }}>
            {children}
        </UserDataContext.Provider>
    );
}

export function useUserData() {
    const context = useContext(UserDataContext);
    if (context === undefined) throw new Error('useUserData must be used within a UserDataProvider');
    return context;
}

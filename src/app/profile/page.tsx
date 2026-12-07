
"use client";

import { Header } from "@/components/header";
import { useUserData } from "@/context/user-data-context";
import { Settings, Grid, Calendar, LogOut, Share2, LayoutGrid, Video, FileText, Plus } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { useEffect, useState } from "react";
import { User } from "@supabase/supabase-js";

import { EditProfileModal } from "@/components/modals/edit-profile-modal";
import { CreateStoryModal } from "@/components/stories/create-story-modal";
import { StoryViewer } from "@/components/stories/story-viewer";
import { useStories } from "@/context/stories-context";
import { useRouter } from "next/navigation";
import { getUserAvatar } from "@/utils/avatar-helpers";
import { ArtifactGallery } from "@/components/artifact-gallery";
import { ARTIFACTS } from "@/lib/artifacts";
import { Lock, CheckCircle, Flame, Triangle, Hexagon, Compass, Skull, Box, Shield, Book, Zap, Activity, BookOpen, Clock } from "lucide-react";

const ICON_MAP = {
    'Flame': Flame,
    'Triangle': Triangle,
    'Hexagon': Hexagon,
    'Compass': Compass,
    'Skull': Skull,
    'Box': Box,
    'Shield': Shield,
    'Book': Book,
    'Zap': Zap,
    'Activity': Activity,
    'BookOpen': BookOpen,
    'Clock': Clock
};

export default function ProfilePage() {
    const { consistencyScore, currentStreak, streakTier, streakStrength, tasks, records, profileStreakMode, calculateAverageStreak, getStreakForDate, defaultFilterTaskId, unlockedArtifacts } = useUserData();
    const { myStories, stories } = useStories();
    const [user, setUser] = useState<User | null>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [profile, setProfile] = useState<any>(null);

    const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
    const [isCreateStoryOpen, setIsCreateStoryOpen] = useState(false);
    const [isArtifactGalleryOpen, setIsArtifactGalleryOpen] = useState(false);
    const [viewingStoryIndex, setViewingStoryIndex] = useState<number | null>(null);
    const [activeTab, setActiveTab] = useState<'artifacts' | 'streaks' | 'history' | 'notes'>('artifacts');
    const [cardFinish, setCardFinish] = useState<'black' | 'silver'>('black');
    const router = useRouter();

    const getUser = async () => {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);

        // Fetch profile data from profiles table
        if (user) {
            const { data: profileData } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();
            setProfile(profileData);
        }
    };

    useEffect(() => {
        getUser();
    }, []);

    const handleLogout = async () => {
        const supabase = createClient();
        try {
            await supabase.auth.signOut();
        } catch (e) {
            console.error("Sign out failed:", e);
        }
        
        // Force cleanup of all cookies on the client side
        if (typeof document !== 'undefined') {
            document.cookie.split(";").forEach((c) => {
                document.cookie = c
                    .replace(/^ +/, "")
                    .replace(/=.*/, "=;expires=" + new Date(0).toUTCString() + ";path=/");
            });
        }
        
        router.push('/login');
    };

    // Derived Stats
    const allRecords = Object.values(records).flat();
    const totalEntries = allRecords.length;
    const historyDates = Object.keys(records).sort((a, b) => b.localeCompare(a));
    const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || "Initiate";
    const displayStreak = profileStreakMode === 'combined'
        ? calculateAverageStreak()
        : getStreakForDate(new Date().toISOString().split('T')[0], defaultFilterTaskId);
    const isSilver = cardFinish === 'silver';

    return (
        <div className="min-h-screen bg-black text-white font-[family-name:var(--font-geist-sans)] pb-28 md:pb-12 relative">
            <div className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_75%_55%_at_50%_-15%,rgba(255,255,255,0.055),transparent)] z-0" />

            {/* Desktop only header */}
            <div className="hidden md:block">
                <Header />
            </div>

            <div className="relative z-10 max-w-3xl mx-auto md:pt-28 px-4 sm:px-6 pt-5 space-y-6">

                {/* AETHER-Inspired Identity Pass Card */}
                <div className={`rounded-[32px] p-6 md:p-8 transition-all duration-500 relative overflow-hidden ${isSilver ? 'aether-silver-card text-zinc-900' : 'aether-card text-white'}`}>
                    {/* Top Brand & Tier Row */}
                    <div className="flex items-center justify-between mb-6">
                        <span className={`font-signature text-3xl leading-none ${isSilver ? 'text-zinc-900' : 'text-white/95'}`}>
                            Gyral
                        </span>
                        <span className={`aether-label ${isSilver ? 'text-zinc-600' : 'text-zinc-400'}`}>
                            {profile?.displayed_artifact_id
                                ? (ARTIFACTS.find(a => a.id === profile.displayed_artifact_id)?.name || 'THE INITIATE')
                                : 'THE INITIATE'}
                        </span>
                    </div>

                    {/* Centered Avatar inside Precision Tick-Mark Dial Ring */}
                    <div className="flex flex-col items-center text-center mb-6">
                        <div
                            onClick={() => {
                                if (myStories.length > 0) {
                                    const index = stories.findIndex(s => s.user_id === user?.id);
                                    if (index !== -1) setViewingStoryIndex(index);
                                } else {
                                    setIsCreateStoryOpen(true);
                                }
                            }}
                            className="relative w-28 h-28 md:w-32 md:h-32 flex items-center justify-center cursor-pointer group"
                        >
                            {/* Precision radial tick ring */}
                            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 128 128">
                                <circle
                                    cx="64"
                                    cy="64"
                                    r="61"
                                    fill="none"
                                    stroke={isSilver ? 'rgba(24,24,27,0.2)' : 'rgba(255,255,255,0.18)'}
                                    strokeWidth="1"
                                />
                                {Array.from({ length: 48 }).map((_, i) => {
                                    const angle = (i / 48) * 2 * Math.PI;
                                    const x1 = 64 + Math.cos(angle) * 55;
                                    const y1 = 64 + Math.sin(angle) * 55;
                                    const x2 = 64 + Math.cos(angle) * 60;
                                    const y2 = 64 + Math.sin(angle) * 60;
                                    return (
                                        <line
                                            key={i}
                                            x1={x1}
                                            y1={y1}
                                            x2={x2}
                                            y2={y2}
                                            stroke={isSilver ? 'rgba(24,24,27,0.3)' : 'rgba(255,255,255,0.22)'}
                                            strokeWidth={i % 4 === 0 ? '1.2' : '0.7'}
                                        />
                                    );
                                })}
                            </svg>

                            <div className={`w-22 h-22 md:w-24 md:h-24 rounded-full overflow-hidden border-2 transition-transform group-hover:scale-105 ${myStories.length > 0 ? 'border-accent' : (isSilver ? 'border-zinc-700/40' : 'border-white/25')}`}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={user?.id ? getUserAvatar(profile?.avatar_url || user?.user_metadata?.avatar_url, profile?.gender, user.id) : '/avatars/default-male1.jpeg.jpeg'}
                                    alt="Profile"
                                    className="w-full h-full object-cover grayscale contrast-110"
                                />
                            </div>
                        </div>

                        <span className={`aether-label mt-4 ${isSilver ? 'text-zinc-600' : 'text-zinc-500'}`}>
                            Identity Record
                        </span>
                        <div className="flex items-center gap-2 mt-1">
                            <h1 className={`text-xl md:text-2xl font-semibold tracking-[0.14em] uppercase ${isSilver ? 'text-zinc-900' : 'text-white'}`}>
                                {displayName}
                            </h1>
                            {profile?.displayed_artifact_id && (() => {
                                const art = ARTIFACTS.find(a => a.id === profile.displayed_artifact_id);
                                if (!art) return null;
                                const Icon = ICON_MAP[art.icon as keyof typeof ICON_MAP] || Box;
                                return (
                                    <div className={`w-5 h-5 rounded-full flex items-center justify-center border ${isSilver ? 'bg-zinc-900/10 border-zinc-900/20' : 'bg-black/60 border-white/15'}`}>
                                        <Icon className="w-3 h-3" style={{ color: art.color }} />
                                    </div>
                                );
                            })()}
                        </div>
                        {(profile?.bio || user?.user_metadata?.bio) && (
                            <p className={`text-xs mt-2 max-w-md whitespace-pre-wrap leading-relaxed ${isSilver ? 'text-zinc-700' : 'text-zinc-400'}`}>
                                {profile?.bio || user?.user_metadata?.bio}
                            </p>
                        )}
                    </div>

                    {/* Hairline-Separated Metrics Grid */}
                    <div className={`grid grid-cols-2 sm:grid-cols-4 gap-y-4 gap-x-2 py-4 border-y text-center ${isSilver ? 'border-zinc-900/15' : 'border-white/[0.08]'}`}>
                        <div>
                            <div className="text-lg md:text-xl font-semibold tabular-nums">{totalEntries}</div>
                            <div className={`text-[9px] uppercase tracking-[0.18em] mt-0.5 ${isSilver ? 'text-zinc-600' : 'text-zinc-500'}`}>Entries</div>
                        </div>
                        <div>
                            <div className="text-lg md:text-xl font-semibold tabular-nums">{displayStreak}</div>
                            <div className={`text-[9px] uppercase tracking-[0.18em] mt-0.5 ${isSilver ? 'text-zinc-600' : 'text-zinc-500'}`}>
                                {profileStreakMode === 'combined' ? 'Avg Streak' : 'Streak'}
                            </div>
                        </div>
                        <div>
                            <div className="text-lg md:text-xl font-semibold tabular-nums">{consistencyScore}%</div>
                            <div className={`text-[9px] uppercase tracking-[0.18em] mt-0.5 ${isSilver ? 'text-zinc-600' : 'text-zinc-500'}`}>Consistency</div>
                        </div>
                        <div>
                            <div className="text-lg md:text-xl font-semibold tabular-nums">{unlockedArtifacts.length}</div>
                            <div className={`text-[9px] uppercase tracking-[0.18em] mt-0.5 ${isSilver ? 'text-zinc-600' : 'text-zinc-500'}`}>Vault</div>
                        </div>
                    </div>

                    {/* Card Footer Signature */}
                    <div className="pt-4 flex items-center justify-between">
                        <span className={`text-[10px] font-mono uppercase tracking-[0.18em] ${isSilver ? 'text-zinc-700' : 'text-zinc-400'}`}>
                            {user?.email?.split('@')[0] || 'GUEST ACCESS'}
                        </span>
                        <span className={`text-[9px] font-mono uppercase tracking-[0.18em] ${isSilver ? 'text-zinc-600' : 'text-zinc-500'}`}>
                            MEMBER · {new Date().getFullYear()}
                        </span>
                    </div>
                </div>

                {/* Tactile Controls Row: BLACK | SILVER Toggle + Action Pills */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="aether-switch-track rounded-full p-1 flex items-center gap-1 self-start sm:self-auto">
                        <button
                            onClick={() => setCardFinish('black')}
                            className={`px-3.5 py-1.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] transition-all ${
                                cardFinish === 'black' ? 'aether-switch-thumb text-white' : 'text-zinc-500 hover:text-zinc-200'
                            }`}
                        >
                            Black
                        </button>
                        <button
                            onClick={() => setCardFinish('silver')}
                            className={`px-3.5 py-1.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.18em] transition-all ${
                                cardFinish === 'silver' ? 'aether-switch-thumb text-white' : 'text-zinc-500 hover:text-zinc-200'
                            }`}
                        >
                            Silver
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            onClick={() => setIsEditProfileOpen(true)}
                            className="px-4 py-2 rounded-full aether-pill text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-200 hover:text-white"
                        >
                            Edit Profile
                        </button>
                        <button
                            onClick={() => setIsArtifactGalleryOpen(true)}
                            className="px-4 py-2 rounded-full aether-pill text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-200 hover:text-white flex items-center gap-1.5 md:hidden"
                        >
                            <Box className="w-3.5 h-3.5" />
                            <span>Vault</span>
                        </button>
                        <button
                            onClick={() => router.push('/settings')}
                            className="w-9 h-9 rounded-full aether-pill flex items-center justify-center text-zinc-300 hover:text-white"
                            title="Settings"
                        >
                            <Settings className="w-4 h-4" />
                        </button>
                        <button
                            onClick={handleLogout}
                            className="w-9 h-9 rounded-full aether-pill flex items-center justify-center text-zinc-400 hover:text-red-400"
                            title="Log Out"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Recessed Segmented Tab Bar */}
                <div className="aether-switch-track rounded-full p-1 flex items-center gap-1">
                    <button
                        onClick={() => setActiveTab('artifacts')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.16em] transition-all ${activeTab === 'artifacts' ? 'aether-switch-thumb text-white' : 'text-zinc-500 hover:text-zinc-200'}`}
                    >
                        <Hexagon className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Vault</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('streaks')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.16em] transition-all ${activeTab === 'streaks' ? 'aether-switch-thumb text-white' : 'text-zinc-500 hover:text-zinc-200'}`}
                    >
                        <Flame className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Streaks</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.16em] transition-all ${activeTab === 'history' ? 'aether-switch-thumb text-white' : 'text-zinc-500 hover:text-zinc-200'}`}
                    >
                        <Calendar className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">History</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('notes')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.16em] transition-all ${activeTab === 'notes' ? 'aether-switch-thumb text-white' : 'text-zinc-500 hover:text-zinc-200'}`}
                    >
                        <FileText className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Notes</span>
                    </button>
                </div>

                {/* Grid Content */}
                {activeTab === 'artifacts' && (
                    <div className="grid grid-cols-3 gap-2.5 md:gap-4 animate-[fadeIn_0.5s_ease-out]">
                        {ARTIFACTS.map((artifact) => {
                            const isUnlocked = unlockedArtifacts.includes(artifact.id);
                            const Icon = ICON_MAP[artifact.icon as keyof typeof ICON_MAP] || Box;

                            return (
                                <div
                                    key={artifact.id}
                                    className={`aspect-square relative group overflow-hidden rounded-[22px] border transition-all ${isUnlocked
                                        ? 'aether-card hover:border-white/25 cursor-pointer'
                                        : 'bg-[#09090b] border-white/[0.05] opacity-45 grayscale'
                                        }`}
                                >
                                    <div className="absolute inset-0 flex flex-col items-center justify-center p-2">
                                        <div
                                            className={`w-9 h-9 md:w-12 md:h-12 rounded-full flex items-center justify-center mb-1.5 transition-transform group-hover:scale-110 ${isUnlocked ? 'aether-pill' : 'bg-white/[0.03]'
                                                }`}
                                            style={isUnlocked ? { boxShadow: `0 0 20px ${artifact.color}35`, color: artifact.color } : {}}
                                        >
                                            <Icon className="w-4 h-4 md:w-5 md:h-5" />
                                        </div>
                                        <span className={`text-[9px] md:text-[10px] uppercase tracking-[0.14em] font-semibold text-center truncate w-full px-1 ${isUnlocked ? 'text-zinc-200' : 'text-zinc-600'}`}>
                                            {artifact.name}
                                        </span>
                                    </div>

                                    {/* Hover Overlay */}
                                    <div className="absolute inset-0 bg-black/90 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-3 text-center pointer-events-none backdrop-blur-sm">
                                        {isUnlocked ? (
                                            <>
                                                <span className="text-[10px] md:text-xs font-bold text-white mb-1">{artifact.name}</span>
                                                <span className="text-[9px] md:text-[10px] text-zinc-400 line-clamp-3 leading-tight">{artifact.description}</span>
                                            </>
                                        ) : (
                                            <>
                                                <Lock className="w-4 h-4 md:w-5 md:h-5 text-zinc-500 mb-1" />
                                                <span className="text-[9px] md:text-[10px] text-zinc-500 font-mono leading-tight">{artifact.condition}</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {activeTab === 'streaks' && (
                    <div className="aether-card rounded-[28px] p-8 text-center animate-[fadeIn_0.5s_ease-out]">
                        <div className="w-14 h-14 mx-auto rounded-full aether-pill flex items-center justify-center mb-4">
                            <Flame className="w-6 h-6 text-zinc-300" />
                        </div>
                        <h3 className="text-2xl font-editorial mb-1">Active Streaks</h3>
                        <p className="text-zinc-500 text-xs mb-8">Chronicle of sustained effort.</p>
                        <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
                            <div className="bg-white/[0.02] border border-white/[0.07] p-5 rounded-[20px] col-span-2">
                                <div className="text-3xl font-light text-white mb-1 tabular-nums">{totalEntries}</div>
                                <div className="aether-label text-zinc-500">Total Entries</div>
                            </div>
                            <div className="bg-white/[0.02] border border-white/[0.07] p-5 rounded-[20px]">
                                <div className="text-3xl font-light text-white mb-1 tabular-nums">
                                    {displayStreak}
                                </div>
                                <div className="aether-label text-zinc-500">{profileStreakMode === 'combined' ? 'Avg Streak' : 'Pinned'}</div>
                            </div>
                            <div className="bg-white/[0.02] border border-white/[0.07] p-5 rounded-[20px]">
                                <div className="text-3xl font-light text-white mb-1 tabular-nums">{consistencyScore}%</div>
                                <div className="aether-label text-zinc-500">Consistency</div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'history' && (
                    <div className="space-y-5 animate-[fadeIn_0.5s_ease-out]">
                        {historyDates.length > 0 ? historyDates.slice(0, 30).map(date => {
                            const dayRecords = records[date].sort((a, b) => {
                                if (a.timestamp && b.timestamp) return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
                                return 0;
                            });

                            return (
                                <div key={date} className="aether-card rounded-[24px] overflow-hidden">
                                    <div className="px-5 py-3.5 border-b border-white/[0.07] flex items-center justify-between">
                                        <div className="font-editorial text-lg text-white">
                                            {new Date(date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                                        </div>
                                        <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-[0.16em]">
                                            {dayRecords.length} entries
                                        </div>
                                    </div>

                                    <div className="divide-y divide-white/[0.06]">
                                        {dayRecords.map((record, i) => {
                                            const task = tasks.find(t => t.id === record.taskId);
                                            const timeStr = record.timestamp
                                                ? new Date(record.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                                : 'Completed';

                                            return (
                                                <div key={i} className="flex items-center gap-4 px-5 py-3.5 hover:bg-white/[0.025] transition-colors">
                                                    <div
                                                        className="w-1.5 h-8 rounded-full shrink-0"
                                                        style={{ backgroundColor: task?.color || '#555' }}
                                                    />

                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center justify-between mb-0.5">
                                                            <h4 className="font-medium text-sm text-white truncate pr-2">
                                                                {task?.name || 'Unknown Task'}
                                                            </h4>
                                                            <span className="text-[10px] text-zinc-500 font-mono shrink-0">
                                                                {timeStr}
                                                            </span>
                                                        </div>

                                                        <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                                                            {record.value !== undefined && (
                                                                <span className="font-mono text-zinc-300">
                                                                    {record.value} {task?.metricConfig?.unit}
                                                                </span>
                                                            )}
                                                            {record.intensity !== null && record.intensity !== undefined && (
                                                                <div className="flex items-center gap-1">
                                                                    <Flame className="w-3 h-3 text-orange-500" />
                                                                    <span>Intensity {record.intensity}</span>
                                                                </div>
                                                            )}
                                                            {!record.value && record.intensity === null && (
                                                                <span>Completed</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        }) : (
                            <div className="aether-card rounded-[24px] text-center py-12 text-zinc-500 text-sm">
                                No history recorded yet. The void awaits your actions.
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'notes' && (
                    <div className="aether-card rounded-[28px] py-12 text-center animate-[fadeIn_0.5s_ease-out]">
                        <div className="w-14 h-14 mx-auto rounded-full aether-pill flex items-center justify-center mb-4">
                            <FileText className="w-6 h-6 text-zinc-300" />
                        </div>
                        <h3 className="text-2xl font-editorial mb-1">Notes</h3>
                        <p className="text-zinc-500 text-xs">Your personal notes are archived in the Notes section.</p>
                    </div>
                )}

            </div>



            <EditProfileModal
                isOpen={isEditProfileOpen}
                onClose={() => setIsEditProfileOpen(false)}
                user={user}
                profile={profile}
                onUpdate={getUser}
            />

            <CreateStoryModal
                isOpen={isCreateStoryOpen}
                onClose={() => setIsCreateStoryOpen(false)}
            />

            {viewingStoryIndex !== null && (
                <StoryViewer
                    initialStoryIndex={viewingStoryIndex}
                    stories={stories}
                    onClose={() => setViewingStoryIndex(null)}
                    onAddStory={() => setIsCreateStoryOpen(true)}
                />
            )}

            <ArtifactGallery isOpen={isArtifactGalleryOpen} onClose={() => setIsArtifactGalleryOpen(false)} />
        </div>
    );
}

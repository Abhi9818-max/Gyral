"use client";

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { LayoutDashboard, Users, Shield, ScrollText, ClipboardList, Flag, Settings, Plus, Flame, Globe, Ghost, Skull, Coins, Menu, X, Search, MessageCircle, Bell, Sword, Home, User, Brain, Trophy, Sparkles } from 'lucide-react';
import { useUserData, NavItemKey } from '@/context/user-data-context';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { createClient } from '@/utils/supabase/client';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { Sigil } from './sigil';
import { AddTaskModal } from './modals/add-task-modal';
import { PactsModal } from './modals/pacts-modal';
import { BankModal } from './modals/bank-modal';
import { SearchModal } from './modals/search-modal';
import { DailyReviewModal } from './modals/daily-review-modal';
import { FriendRequestsModal } from './modals/friend-requests-modal';
import { getUserAvatar } from '@/utils/avatar-helpers';
import { useMessageNotifications } from '@/context/message-notification-context';

import { FactionPickerModal } from './modals/faction-picker-modal';
import { StoreModal } from './modals/store-modal';

import { InvestmentModal } from './modals/investment-modal';
import { ImportTimetableModal } from './modals/import-timetable-modal';

export function Header() {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPactsModalOpen, setIsPactsModalOpen] = useState(false);
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isDailyReviewModalOpen, setIsDailyReviewModalOpen] = useState(false);
  const [isFriendRequestsModalOpen, setIsFriendRequestsModalOpen] = useState(false);
  const [isFactionModalOpen, setIsFactionModalOpen] = useState(false);
  const [isInvestmentModalOpen, setIsInvestmentModalOpen] = useState(false);
  const [isStoreModalOpen, setIsStoreModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { consistencyScore, currentStreak, streakStatus, streakTier, streakStrength, activeFilterTaskId, tasks, currentFaction, user, profile, noxBalance, navPreferences } = useUserData();
  const { unreadCount, friendRequestCount } = useMessageNotifications();
  const router = useRouter();

  // Smart Header Logic
  const pathname = usePathname();
  const isHome = pathname === '/dashboard';
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Show if near top or scrolling up
      if (currentScrollY < 10) {
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY.current && currentScrollY > 100) {
        setIsVisible(false); // Hide
      } else {
        setIsVisible(true); // Show
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const getFlameColor = () => {
    if (currentStreak === 0) return "text-zinc-600";
    if (streakStrength >= 30) return "text-purple-500 drop-shadow-[0_0_10px_rgba(168,85,247,0.8)]"; // Relentless
    if (streakStrength >= 15) return "text-blue-500 drop-shadow-[0_0_8px_rgba(59,130,246,0.6)]"; // Strong
    if (streakStrength >= 5) return "text-orange-500 drop-shadow-[0_0_8px_rgba(249,115,22,0.5)]"; // Normal
    return "text-yellow-500 drop-shadow-[0_0_5px_rgba(234,179,8,0.5)]"; // Weak/Spark
  };

  // Easter Egg Listener
  useEffect(() => {
    const handleOpenDailyReview = () => setIsDailyReviewModalOpen(true);
    window.addEventListener('openDailyReview', handleOpenDailyReview);
    return () => window.removeEventListener('openDailyReview', handleOpenDailyReview);
  }, []);

  const getFlameAnimation = () => {
    if (streakStatus === 'at-risk') return "animate-[flicker_2s_ease-in-out_infinite]";
    if (streakStatus === 'safe' && currentStreak > 0) return "animate-[pulse-slow_4s_ease-in-out_infinite]";
    if (streakTier === 'committed') return "animate-[blue-pulse_3s_ease-in-out_infinite]";
    return "";
  };

  const getStrengthLabel = () => {
    if (currentStreak === 0) return "";
    if (streakStrength >= 30) return "RELENTLESS";
    if (streakStrength >= 15) return "STRONG";
    if (streakStrength >= 5) return "NORMAL";
    return "WEAK";
  };

  const activeTask = activeFilterTaskId ? tasks.find(t => t.id === activeFilterTaskId) : null;

  const getTooltipText = () => {
    const contextLabel = activeTask ? ` • ${activeTask.name}` : "";
    if (currentStreak === 0) return "Start a streak today.";
    if (streakStatus === 'at-risk') return `Day ${currentStreak}${contextLabel}. Risk imminent.`;
    return `Day ${currentStreak}${contextLabel} • Heat: ${streakStrength.toFixed(1)} (${getStrengthLabel()})`;
  };

  const formattedTopDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).toUpperCase();

  return (
    <>
      <header className={`${isHome ? 'flex' : 'hidden md:flex'} items-center justify-between gap-2 px-3.5 sm:px-6 md:px-8 py-3 md:py-3.5 border-b border-white/[0.07] bg-black/80 backdrop-blur-2xl fixed top-0 inset-x-0 z-50 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] transform-gpu ${isVisible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}`}>
        <div className="flex items-center gap-3 relative group cursor-pointer min-w-0 shrink">
          <Link href="/dashboard" className="relative flex items-center gap-3">
            <span className="text-base sm:text-lg md:text-2xl font-light tracking-[0.26em] sm:tracking-[0.38em] text-white/95 hover:text-white transition-all duration-500 uppercase">
              GYRAL
            </span>
          </Link>
          <span className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1 rounded-full aether-pill text-[10px] font-mono tracking-[0.18em] text-zinc-400">
            <span className="text-white/70">✦</span>
            <span>N° {String(currentStreak).padStart(2, '0')}</span>
            <span className="text-white/25">·</span>
            <span>{formattedTopDate}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 md:gap-3 shrink-0">
          {/* Streak Indicator - Obsidian Glass Pill */}
          <div className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full aether-pill relative group cursor-help">
            <Flame
              className={`w-3.5 h-3.5 md:w-4 md:h-4 transition-all duration-500 ${getFlameColor()} ${getFlameAnimation()}`}
              fill={currentStreak > 0 ? "currentColor" : "none"}
            />
            <span className={`text-xs md:text-sm font-semibold font-mono tabular-nums ${currentStreak > 0 ? 'text-white' : 'text-zinc-500'}`}>
              {currentStreak}
            </span>
            {currentStreak > 0 && (
              <span className="hidden sm:inline text-[9px] font-semibold text-zinc-400 ml-1 border-l border-white/10 pl-2 uppercase tracking-[0.18em]">
                {getStrengthLabel()}
              </span>
            )}
            <div className="absolute top-full right-0 mt-2.5 bg-[#0a0a0c] border border-white/15 text-[11px] text-zinc-200 px-3 py-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-2xl">
              {getTooltipText()}
            </div>
          </div>

          {/* Nox Balance Indicator - Obsidian Glass Pill with Amber Accent */}
          <div 
            onClick={() => router.push('/bank')}
            className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full aether-pill border-amber-500/20 hover:border-amber-400/40 cursor-pointer group select-none"
            title="Nox Balance (Iron Bank)"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs md:text-sm font-semibold font-mono tabular-nums text-amber-400">
              {noxBalance} <span className="hidden xs:inline text-[10px] tracking-[0.15em] uppercase text-amber-400/75">Nox</span>
            </span>
          </div>

          {/* Universal Circular Glass Menu Button */}
          <button
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full aether-pill flex items-center justify-center text-zinc-300 hover:text-white relative shrink-0 ${currentFaction ? 'p-1' : ''}`}
            onClick={() => {
              const defaultNavKeys: NavItemKey[] = ['world', 'bank', 'goals'];
              const activeNavKeys = (navPreferences && navPreferences.length > 0) ? navPreferences : defaultNavKeys;
              const isPinned = (key: NavItemKey) => activeNavKeys.includes(key);

              const rowClass = "w-full flex items-center gap-3 px-4 py-3 border-b border-white/[0.06] hover:bg-white/[0.04] transition-all text-left relative";
              const buttonsHtml = [
                !isPinned('messages') ? `<button id="messages-btn" class="${rowClass}">
                  <span class="text-sm opacity-80">💬</span>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-zinc-200">Messages</span>
                  ${unreadCount > 0 ? `<span class="ml-auto px-2 py-0.5 bg-blue-500/20 border border-blue-400/40 text-blue-300 text-[10px] font-mono font-bold rounded-full">${unreadCount > 9 ? '9+' : unreadCount}</span>` : ''}
                </button>` : '',
                `<button id="friend-requests-btn" class="${rowClass}">
                  <svg class="w-4 h-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-zinc-200">Friend Requests</span>
                  ${friendRequestCount > 0 ? `<span class="ml-auto px-2 py-0.5 bg-purple-500/20 border border-purple-400/40 text-purple-300 text-[10px] font-mono font-bold rounded-full">${friendRequestCount > 9 ? '9+' : friendRequestCount}</span>` : ''}
                </button>`,
                `<button id="faction-btn" class="${rowClass}">
                   <span class="text-sm opacity-80">🚩</span>
                   <span class="text-xs font-medium tracking-[0.14em] uppercase text-zinc-200">House</span>
                </button>`,
                !isPinned('bank') ? `<button id="bank-btn" class="${rowClass}">
                  <span class="text-sm text-amber-400">💰</span>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-zinc-200">Bank</span>
                </button>` : '',
                !isPinned('chat') ? `<button id="chat-rooms-btn" class="${rowClass}">
                  <span class="text-sm text-sky-400">💬</span>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-zinc-200">Chat Rooms</span>
                </button>` : '',
                !isPinned('world') ? `<button id="world-nav-btn" class="${rowClass}">
                  <span class="text-sm opacity-80">🌍</span>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-zinc-200">World</span>
                </button>` : '',
                !isPinned('memento') ? `<button id="memento-nav-btn" class="${rowClass}">
                  <span class="text-sm opacity-80">💀</span>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-zinc-200">Memento</span>
                </button>` : '',
                (!isPinned('pacts') && !isPinned('citadel')) ? `<button id="pacts-btn" class="${rowClass}">
                  <span class="text-sm opacity-80">📜</span>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-zinc-200">Pacts</span>
                </button>` : '',
                `<button id="import-timetable-btn" class="${rowClass} bg-accent/[0.06] hover:bg-accent/[0.12]">
                  <span class="text-sm">✨</span>
                  <span class="text-xs font-semibold tracking-[0.14em] uppercase text-accent">Import AI Timetable</span>
                </button>`,
                !isPinned('goals') ? `<button id="goals-nav-btn" class="${rowClass}">
                  <span class="text-sm opacity-80">🎯</span>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-zinc-200">Goals</span>
                </button>` : '',
                !isPinned('bucket') ? `<button id="bucket-list-nav-btn" class="${rowClass}">
                  <span class="text-sm opacity-80">📝</span>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-zinc-200">Bucket List</span>
                </button>` : '',
                !isPinned('notes') ? `<button id="notes-nav-btn" class="${rowClass}">
                  <span class="text-sm opacity-80">📋</span>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-zinc-200">Notes</span>
                </button>` : '',
                `<button id="habits-btn" class="${rowClass}">
                  <span class="text-sm opacity-80">➕</span>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-zinc-200">Manage Habits</span>
                </button>`,
                `<button id="daily-review-btn" class="${rowClass}">
                  <span class="text-sm opacity-80">🌙</span>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-indigo-300">Daily Review</span>
                </button>`,
                `<button id="settings-nav-btn" class="${rowClass}">
                  <span class="text-sm opacity-80">⚙️</span>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-zinc-200">Settings</span>
                </button>`,
                `<button id="logout-btn" class="w-full flex items-center gap-3 px-4 py-3 hover:bg-red-500/10 transition-all text-left">
                  <svg class="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
                  <span class="text-xs font-medium tracking-[0.14em] uppercase text-red-400">Logout</span>
                </button>`
              ].filter(Boolean).join('');

              const menuDiv = document.createElement('div');
              menuDiv.className = 'fixed inset-0 bg-black/80 backdrop-blur-md z-[60] animate-in fade-in duration-200';
              menuDiv.innerHTML = `
                <div class="absolute top-20 right-4 md:right-8 aether-card rounded-[28px] w-72 max-h-[72vh] overflow-y-auto">
                  <div class="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
                    <div>
                      <span class="block text-[9px] font-mono tracking-[0.22em] uppercase text-zinc-500">INDEX</span>
                      <h3 class="font-editorial text-xl text-white leading-tight">Directory</h3>
                    </div>
                    <button id="close-menu" class="w-8 h-8 rounded-full aether-pill flex items-center justify-center text-zinc-400 hover:text-white transition-all">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                  </div>
                  <div class="py-1">
                    ${buttonsHtml}
                  </div>
                </div>
              `;
              document.body.appendChild(menuDiv);
 
              const closeMenu = () => {
                if (document.body.contains(menuDiv)) {
                  document.body.removeChild(menuDiv);
                }
              };
              menuDiv.addEventListener('click', (e) => {
                if (e.target === menuDiv) closeMenu();
              });
              document.getElementById('close-menu')?.addEventListener('click', closeMenu);

              document.getElementById('messages-btn')?.addEventListener('click', () => {
                closeMenu();
                router.push('/messages');
              });
              document.getElementById('friend-requests-btn')?.addEventListener('click', () => {
                closeMenu();
                setIsFriendRequestsModalOpen(true);
              });
              document.getElementById('faction-btn')?.addEventListener('click', () => {
                closeMenu();
                setIsFactionModalOpen(true);
              });
              document.getElementById('bank-btn')?.addEventListener('click', () => {
                closeMenu();
                router.push('/bank');
              });
              document.getElementById('chat-rooms-btn')?.addEventListener('click', () => {
                closeMenu();
                router.push('/chat');
              });
              document.getElementById('world-nav-btn')?.addEventListener('click', () => {
                closeMenu();
                router.push('/world');
              });
              document.getElementById('memento-nav-btn')?.addEventListener('click', () => {
                closeMenu();
                router.push('/memento');
              });
              document.getElementById('pacts-btn')?.addEventListener('click', () => {
                closeMenu();
                setIsPactsModalOpen(true);
              });
              document.getElementById('import-timetable-btn')?.addEventListener('click', () => {
                closeMenu();
                window.dispatchEvent(new CustomEvent('openAiImportBottomSheet'));
              });
              document.getElementById('goals-nav-btn')?.addEventListener('click', () => {
                closeMenu();
                router.push('/goals');
              });
              document.getElementById('bucket-list-nav-btn')?.addEventListener('click', () => {
                closeMenu();
                router.push('/bucket-list');
              });
              document.getElementById('notes-nav-btn')?.addEventListener('click', () => {
                closeMenu();
                router.push('/notes');
              });
              document.getElementById('habits-btn')?.addEventListener('click', () => {
                closeMenu();
                setIsAddModalOpen(true);
              });
              document.getElementById('daily-review-btn')?.addEventListener('click', () => {
                closeMenu();
                setIsDailyReviewModalOpen(true);
              });
              document.getElementById('settings-nav-btn')?.addEventListener('click', () => {
                closeMenu();
                router.push('/settings');
              });
              document.getElementById('logout-btn')?.addEventListener('click', async () => {
                closeMenu();
                const { createClient } = await import('@/utils/supabase/client');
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
              });
            }}
          >
            {currentFaction ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={currentFaction.sigilUrl} alt={currentFaction.name} className="w-full h-full object-cover rounded-full" />
              </>
            ) : (
              <Menu className="w-5 h-5" />
            )}
            {(friendRequestCount > 0 || unreadCount > 0) && (
              <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-black animate-pulse"></span>
            )}
          </button>
        </div>
      </header>


      <AddTaskModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} />
      <PactsModal isOpen={isPactsModalOpen} onClose={() => setIsPactsModalOpen(false)} />
      <BankModal isOpen={isBankModalOpen} onClose={() => setIsBankModalOpen(false)} />
      <SearchModal isOpen={isSearchModalOpen} onClose={() => setIsSearchModalOpen(false)} />
      <FriendRequestsModal
        isOpen={isFriendRequestsModalOpen}
        onClose={() => setIsFriendRequestsModalOpen(false)}
        currentUserId={user?.id || ''}
      />
      <DailyReviewModal
        isOpen={isDailyReviewModalOpen}
        onClose={() => setIsDailyReviewModalOpen(false)}
      />
      <FactionPickerModal isOpen={isFactionModalOpen} onClose={() => setIsFactionModalOpen(false)} />
      <InvestmentModal isOpen={isInvestmentModalOpen} onClose={() => setIsInvestmentModalOpen(false)} />
      <StoreModal isOpen={isStoreModalOpen} onClose={() => setIsStoreModalOpen(false)} />
      <ImportTimetableModal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} />
    </>
  );
}

"use client";

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
    Home, Globe, Flame, Coins, Shield, Sword,
    ClipboardList, MessageCircle, MessageSquare, ScrollText, User, Skull, Infinity
} from 'lucide-react';
import { useUserData, ALL_NAV_ITEMS, NavItemKey } from '@/context/user-data-context';
import { useToday } from '@/hooks/use-today';
import { getUserAvatar } from '@/utils/avatar-helpers';
import { haptic } from '@/utils/haptic';
import { sfx } from '@/utils/sfx';
import { BankModal } from './modals/bank-modal';
import { PactsModal } from './modals/pacts-modal';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
    Home, Globe, Flame, Coins, Shield, Sword,
    ClipboardList, MessageCircle, MessageSquare, ScrollText, User, Skull, Infinity
};

export function MobileNav() {
    const pathname = usePathname();
    const { navPreferences, profile, user, pacts, isLoaded } = useUserData();
    const todayStr = useToday();

    const [isBankModalOpen, setIsBankModalOpen] = useState(false);
    const [isPactsModalOpen, setIsPactsModalOpen] = useState(false);

    // Fallback nav preferences if loading or empty
    const defaultNavKeys: NavItemKey[] = ['world', 'bank', 'goals'];
    const currentNavPrefs = (navPreferences && navPreferences.length > 0) ? navPreferences : defaultNavKeys;

    // Get the actual nav items based on preferences
    const activeNavItems = currentNavPrefs
        .map(key => ALL_NAV_ITEMS.find(item => item.key === key))
        .filter(Boolean) as typeof ALL_NAV_ITEMS;

    const handleAction = (key: NavItemKey) => {
        if (key === 'bank') setIsBankModalOpen(true);
        if (key === 'pacts') setIsPactsModalOpen(true);
    };

    const playClickFeedback = () => {
        haptic.light();
        sfx.playClick();
    };

    const isActive = (href: string) => {
        if (href === '/dashboard') return pathname === '/dashboard';
        return pathname.startsWith(href);
    };

    // Hide nav on full-screen pages like notes editor and AI import page
    const hideNav = pathname.startsWith('/notes') || pathname.startsWith('/import-timetable');

    if (hideNav) return null;

    const avatarSrc = user?.id
        ? getUserAvatar(profile?.avatar_url, profile?.gender, user.id)
        : null;

    // Check for incomplete pacts today
    const todaysPacts = pacts[todayStr] || [];
    const hasIncompletePacts = todaysPacts.some(p => !p.isCompleted);

    if (hideNav) return null;

    return (
        <>
            <nav className="md:hidden fixed bottom-3 left-2.5 right-2.5 max-w-md mx-auto rounded-full aether-dock z-[60] px-1.5 py-1.5">
                <div className="flex items-center justify-between gap-0.5">
                    {/* Home Button - Fixed */}
                    <Link
                        href="/dashboard"
                        onClick={playClickFeedback}
                        className={`flex flex-col items-center justify-center flex-1 min-w-0 py-1.5 px-1 sm:px-2 rounded-full transition-all duration-200 relative ${
                            isActive('/dashboard')
                                ? 'aether-switch-thumb text-white'
                                : 'text-zinc-500 hover:text-zinc-200'
                        }`}
                    >
                        <Home
                            className="w-[17px] h-[17px] transition-transform shrink-0"
                            strokeWidth={isActive('/dashboard') ? 2.2 : 1.75}
                        />
                        <span className="text-[8px] font-semibold tracking-[0.08em] sm:tracking-[0.14em] uppercase mt-0.5 leading-none truncate max-w-full">
                            Home
                        </span>
                    </Link>

                    {/* Dynamic User Items */}
                    {activeNavItems.map((item) => {
                        const Icon = ICON_MAP[item.icon];
                        if (!Icon) return null;
                        const active = item.href ? isActive(item.href) : false;
                        const shortLabel = item.label.split(' ')[0];

                        const showRedDot = (item.key === 'pacts' || item.key === 'citadel') && hasIncompletePacts;

                        if (item.href) {
                            return (
                                <Link
                                    key={item.key}
                                    href={item.href}
                                    onClick={playClickFeedback}
                                    className={`flex flex-col items-center justify-center flex-1 min-w-0 py-1.5 px-1 sm:px-2 rounded-full transition-all duration-200 relative ${
                                        active
                                            ? 'aether-switch-thumb text-white'
                                            : 'text-zinc-500 hover:text-zinc-200'
                                    }`}
                                >
                                    <div className="relative">
                                        <Icon
                                            className="w-[17px] h-[17px] transition-transform shrink-0"
                                            strokeWidth={active ? 2.2 : 1.75}
                                        />
                                        {showRedDot && (
                                            <div className="absolute -top-0.5 -right-1 w-2 h-2 bg-red-500 rounded-full ring-2 ring-black" />
                                        )}
                                    </div>
                                    <span className="text-[8px] font-semibold tracking-[0.08em] sm:tracking-[0.14em] uppercase mt-0.5 leading-none truncate max-w-full">
                                        {shortLabel}
                                    </span>
                                </Link>
                            );
                        }

                        return (
                            <button
                                key={item.key}
                                onClick={() => {
                                    playClickFeedback();
                                    handleAction(item.key);
                                }}
                                className="flex flex-col items-center justify-center flex-1 min-w-0 py-1.5 px-1 sm:px-2 rounded-full text-zinc-500 hover:text-zinc-200 transition-all duration-200 relative"
                            >
                                <div className="relative">
                                    <Icon className="w-[17px] h-[17px] shrink-0" strokeWidth={1.75} />
                                    {showRedDot && (
                                        <div className="absolute -top-0.5 -right-1 w-2 h-2 bg-red-500 rounded-full ring-2 ring-black" />
                                    )}
                                </div>
                                <span className="text-[8px] font-semibold tracking-[0.08em] sm:tracking-[0.14em] uppercase mt-0.5 leading-none truncate max-w-full">
                                    {shortLabel}
                                </span>
                            </button>
                        );
                    })}

                    {/* Profile Button - Fixed */}
                    <Link
                        href="/profile"
                        onClick={playClickFeedback}
                        className={`flex flex-col items-center justify-center flex-1 min-w-0 py-1.5 px-1 sm:px-2 rounded-full transition-all duration-200 relative ${
                            isActive('/profile')
                                ? 'aether-switch-thumb text-white'
                                : 'text-zinc-500 hover:text-zinc-200'
                        }`}
                    >
                        <div className={`w-[17px] h-[17px] rounded-full border flex items-center justify-center overflow-hidden transition-all shrink-0 ${isActive('/profile') ? 'border-white' : 'border-white/30'} bg-zinc-900`}>
                            {avatarSrc ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                    src={avatarSrc}
                                    alt="Profile"
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).style.display = 'none';
                                    }}
                                />
                            ) : (
                                <User className="w-3 h-3 text-white/60" />
                            )}
                        </div>
                        <span className="text-[8px] font-semibold tracking-[0.08em] sm:tracking-[0.14em] uppercase mt-0.5 leading-none truncate max-w-full">
                            Profile
                        </span>
                    </Link>
                </div>
            </nav>

            <BankModal isOpen={isBankModalOpen} onClose={() => setIsBankModalOpen(false)} />
            <PactsModal isOpen={isPactsModalOpen} onClose={() => setIsPactsModalOpen(false)} />
        </>
    );
}

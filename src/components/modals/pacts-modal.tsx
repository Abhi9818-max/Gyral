"use client";

import { X } from 'lucide-react';
import { PactWidget } from '../pacts-widget';

interface PactsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function PactsModal({ isOpen, onClose }: PactsModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 pt-12 sm:p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/80 backdrop-blur-md animate-[fadeIn_0.3s_ease-out]"
                onClick={onClose}
            />

            {/* Modal Content */}
            <div className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-transparent animate-[scaleIn_0.3s_ease-out]">
                <button
                    onClick={onClose}
                    className="sticky top-2 float-right z-20 mr-2 mt-2 sm:fixed sm:top-4 sm:right-4 w-9 h-9 rounded-full bg-black/80 border border-white/15 flex items-center justify-center text-white/70 hover:text-white transition-colors"
                    aria-label="Close pacts modal"
                >
                    <X className="w-5 h-5" />
                </button>

                <PactWidget />
            </div>
        </div>
    );
}

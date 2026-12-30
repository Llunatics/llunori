'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  User,
  BookMarked,
  BookCopy,
  Moon,
  Sun,
  LogIn,
  LogOut,
  ChevronLeft,
} from 'lucide-react';
import { useCollection } from '@/hooks/use-collection';
import { useProfile, profileInitials } from '@/hooks/use-profile';
import { useTheme } from '@/hooks/use-theme';

export function ProfileMenu() {
  const { ownedItems, wishlistItems, isLoaded, importJSON } = useCollection();
  const { profile, isSignedIn, signIn, signOut } = useProfile();
  const { theme, setTheme, mounted } = useTheme();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'main' | 'signin'>('main');
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setView('main');
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setView('main');
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    setView('main');
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    if (importJSON(text)) close();
  };

  const ownedCount = isLoaded ? ownedItems.length : 0;
  const wishlistCount = isLoaded ? wishlistItems.length : 0;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Menu profil dan koleksi"
        className="relative h-9 w-9 rounded-lg border border-border-medium bg-surface hover:bg-surface-raised hover:border-border-bold flex items-center justify-center text-editorial-muted hover:text-editorial-title transition-colors duration-150"
      >
        {isSignedIn && profile ? (
          <span className="font-mono text-xs font-semibold text-editorial-title">
            {profileInitials(profile.name)}
          </span>
        ) : (
          <User className="w-4 h-4" />
        )}
        {ownedCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-accent-fg text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums">
            {ownedCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-[calc(100vw-2rem)] max-w-[296px] sm:w-72 rounded-xl lln-popover p-2 lln-view-enter"
        >
          {view === 'signin' ? (
            <div className="p-2">
              <button
                type="button"
                onClick={() => setView('main')}
                className="flex items-center gap-1 text-xs text-editorial-muted hover:text-editorial-title transition-colors mb-3"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Kembali
              </button>
              <h3 className="text-sm font-semibold text-editorial-title">
                Profil Kolektor Lokal
              </h3>
              <p className="text-xs text-editorial-muted mt-1 leading-relaxed">
                Tersimpan lokal di perangkat ini — tanpa akun dan tanpa server.
              </p>
              <form
                className="mt-3.5 space-y-2.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!name.trim()) return;
                  signIn(name, tag);
                  close();
                }}
              >
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={24}
                  required
                  placeholder="Nama panggilan"
                  className="w-full rounded-lg bg-surface-sunken border border-border-medium px-3 py-2 text-base sm:text-xs text-editorial-title placeholder:text-editorial-faint focus:outline-none focus:border-border-bold"
                />
                <input
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  maxLength={40}
                  placeholder="Catatan singkat (opsional)"
                  className="w-full rounded-lg bg-surface-sunken border border-border-medium px-3 py-2 text-base sm:text-xs text-editorial-title placeholder:text-editorial-faint focus:outline-none focus:border-border-bold"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-accent text-accent-fg py-2 px-3.5 text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  Simpan di Perangkat
                </button>
              </form>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="mt-3 w-full text-center text-xs text-editorial-muted hover:text-editorial-title transition-colors"
              >
                Pulihkan dari file cadangan JSON
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => handleImportFile(e.target.files?.[0])}
              />
            </div>
          ) : (
            <>
              {/* Identity header */}
              <div className="p-2.5 rounded-lg bg-surface-sunken border border-border-subtle flex items-center gap-3">
                {isSignedIn && profile ? (
                  <>
                    <span className="w-8 h-8 shrink-0 rounded-lg bg-surface-raised border border-border-medium font-mono font-semibold text-xs text-editorial-title flex items-center justify-center">
                      {profileInitials(profile.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-editorial-title truncate">
                        {profile.name}
                      </p>
                      <p className="text-[11px] font-mono text-editorial-muted truncate tabular-nums">
                        {ownedCount} dimiliki · {wishlistCount} wishlist
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="w-8 h-8 shrink-0 rounded-lg bg-surface-raised border border-border-subtle flex items-center justify-center text-editorial-muted">
                      <User className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-editorial-title">
                        Kolektor Lokal
                      </p>
                      <p className="text-[11px] text-editorial-muted leading-snug">
                        Tersimpan di browser
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setView('signin')}
                      className="shrink-0 px-2.5 py-1.5 rounded-lg bg-accent text-accent-fg text-xs font-medium hover:opacity-90 transition-opacity"
                    >
                      Masuk
                    </button>
                  </>
                )}
              </div>

              {/* Navigation entries */}
              <div className="py-1.5 space-y-0.5">
                <Link
                  href="/library"
                  onClick={close}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-surface-raised transition-colors"
                >
                  <BookMarked className="w-4 h-4 text-editorial-muted shrink-0" />
                  <span className="flex-1 text-[13px] text-editorial-title">
                    Koleksi &amp; Rak Buku
                  </span>
                  {ownedCount > 0 && (
                    <span className="font-mono text-[11px] text-editorial-muted tabular-nums">
                      {ownedCount}
                    </span>
                  )}
                </Link>
                <Link
                  href="/bind-up"
                  onClick={close}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-surface-raised transition-colors"
                >
                  <BookCopy className="w-4 h-4 text-editorial-muted shrink-0" />
                  <span className="flex-1 text-[13px] text-editorial-title">
                    Edisi Bind-Up &amp; Omnibus
                  </span>
                </Link>
              </div>

              {/* Display mode */}
              <div className="pt-2 border-t border-border-subtle px-1 pb-1">
                <div className="flex items-center justify-between px-1.5 mb-1.5">
                  <span className="text-[11px] font-mono text-editorial-muted">
                    Tampilan
                  </span>
                </div>
                <div className="grid grid-cols-2 p-0.5 rounded-lg bg-surface-sunken border border-border-subtle">
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs transition-colors ${
                      mounted && theme === 'dark'
                        ? 'bg-surface-raised text-editorial-title font-medium'
                        : 'text-editorial-muted hover:text-editorial-title'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" /> Gelap
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs transition-colors ${
                      mounted && theme === 'light'
                        ? 'bg-surface-raised text-editorial-title font-medium'
                        : 'text-editorial-muted hover:text-editorial-title'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" /> Terang
                  </button>
                </div>
              </div>

              {/* Account footer */}
              <div className="pt-1.5 mt-1.5 border-t border-border-subtle">
                {isSignedIn ? (
                  <button
                    type="button"
                    onClick={() => {
                      signOut();
                      close();
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs text-danger hover:bg-danger/10 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Keluar dari Profil
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setView('signin')}
                    className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs text-editorial-muted hover:bg-surface-raised hover:text-editorial-title transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5" /> Buat Profil Lokal
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

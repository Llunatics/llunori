'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  User,
  BookMarked,
  Bookmark,
  Database,
  Info,
  Moon,
  Sun,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Download,
  Upload,
} from 'lucide-react';
import { useCollection } from '@/hooks/use-collection';
import { useProfile, profileInitials } from '@/hooks/use-profile';
import { useTheme } from '@/hooks/use-theme';
import { SegmentedTabs } from '@/components/motion/segmented-tabs';
import { LlunoriMark } from '@/components/brand/llunori-logo';
import { EASE_OUT } from '@/lib/ease';

type MenuView = 'main' | 'signin' | 'backup' | 'about';

export function ProfileMenu({ compact = false }: { compact?: boolean }) {
  const { ownedItems, wishlistItems, isLoaded, exportJSON, importJSON } = useCollection();
  const { profile, isSignedIn, signIn, signOut } = useProfile();
  const { theme, setTheme, mounted } = useTheme();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<MenuView>('main');
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setView('main');
        setBackupNotice(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setView('main');
        setBackupNotice(null);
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
    setBackupNotice(null);
  };

  const openProfileForm = () => {
    setName(profile?.name ?? '');
    setTag(profile?.tag ?? '');
    setView('signin');
  };

  const handleExport = () => {
    const dataStr = exportJSON();
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `llunori-koleksi-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice({ ok: true, text: 'Cadangan JSON diunduh.' });
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    if (importJSON(text)) {
      setBackupNotice({ ok: true, text: 'Koleksi berhasil dipulihkan.' });
    } else {
      setBackupNotice({ ok: false, text: 'Format file JSON tidak valid.' });
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const ownedCount = isLoaded ? ownedItems.length : 0;
  const wishlistCount = isLoaded ? wishlistItems.length : 0;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setBackupNotice(null);
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Menu profil dan koleksi"
        className={`relative rounded-lg border border-border-medium bg-surface/90 hover:bg-surface-raised hover:border-border-bold flex items-center justify-center text-editorial-muted hover:text-editorial-title transition-[width,height,background-color,border-color,color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.95] ${
          compact ? 'h-8 w-8' : 'h-9 w-9'
        }`}
      >
        {isSignedIn && profile ? (
          <span className="font-mono text-xs font-semibold text-editorial-title">
            {profileInitials(profile.name)}
          </span>
        ) : (
          <User className="w-4 h-4" />
        )}
        <AnimatePresence>
          {ownedCount > 0 && (
            <motion.span
              key="owned-badge"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.16, ease: EASE_OUT }}
              className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-accent-fg text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums"
            >
              {ownedCount}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="profile-popover"
            role="menu"
            data-testid="profile-menu-popover"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-[232px] sm:w-[244px] max-w-[calc(100vw-2rem)] rounded-xl lln-popover origin-top-right overflow-hidden"
          >
            <AnimatePresence mode="wait" initial={false}>
              {view === 'signin' ? (
                <motion.div
                  key="signin"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, x: 8 }}
                  transition={{ duration: 0.15, ease: EASE_OUT }}
                  className="p-3.5"
                >
                  <button
                    type="button"
                    onClick={() => setView('main')}
                    className="inline-flex items-center gap-1 text-[11px] text-editorial-muted hover:text-editorial-title transition-colors mb-2.5"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Kembali</span>
                  </button>

                  <h3 className="text-[13px] font-semibold text-editorial-title tracking-[-0.01em]">
                    {isSignedIn ? 'Ubah Profil Lokal' : 'Profil Kolektor Lokal'}
                  </h3>
                  <p className="text-[11px] text-editorial-muted mt-1 leading-relaxed">
                    Disimpan lokal di perangkat — tanpa akun dan tanpa server.
                  </p>

                  <form
                    className="mt-3 space-y-2"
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
                      className="w-full h-8 rounded-lg bg-surface-sunken border border-border-medium px-2.5 text-base sm:text-xs text-editorial-title placeholder:text-editorial-faint focus:outline-none focus:border-border-bold transition-colors"
                    />
                    <input
                      value={tag}
                      onChange={(e) => setTag(e.target.value)}
                      maxLength={40}
                      placeholder="Catatan singkat (opsional)"
                      className="w-full h-8 rounded-lg bg-surface-sunken border border-border-medium px-2.5 text-base sm:text-xs text-editorial-title placeholder:text-editorial-faint focus:outline-none focus:border-border-bold transition-colors"
                    />
                    <button
                      type="submit"
                      className="w-full h-8 rounded-lg bg-accent text-accent-fg text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-[opacity,transform]"
                    >
                      Simpan di Perangkat
                    </button>
                  </form>
                </motion.div>
              ) : view === 'backup' ? (
                <motion.div
                  key="backup"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, x: 8 }}
                  transition={{ duration: 0.15, ease: EASE_OUT }}
                  className="p-3.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setView('main');
                      setBackupNotice(null);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-editorial-muted hover:text-editorial-title transition-colors mb-2.5"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Kembali</span>
                  </button>

                  <h3 className="text-[13px] font-semibold text-editorial-title tracking-[-0.01em]">
                    Cadangan Data
                  </h3>
                  <p className="text-[11px] font-mono text-editorial-muted mt-1 tabular-nums">
                    {ownedCount} dimiliki · {wishlistCount} wishlist
                  </p>

                  <div className="mt-3 space-y-1.5">
                    <button
                      type="button"
                      onClick={handleExport}
                      className="w-full h-8 px-3 rounded-lg bg-accent text-accent-fg text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-[opacity,transform]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Ekspor JSON</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="w-full h-8 px-3 rounded-lg border border-border-medium bg-surface-raised/70 hover:bg-surface-raised text-editorial-title text-xs font-medium inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-[background-color,transform]"
                    >
                      <Upload className="w-3.5 h-3.5 text-editorial-muted" />
                      <span>Impor JSON</span>
                    </button>

                    <input
                      ref={fileRef}
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={(e) => handleImportFile(e.target.files?.[0])}
                    />
                  </div>

                  {backupNotice && (
                    <p
                      className={`mt-2.5 text-[11px] font-mono leading-snug ${
                        backupNotice.ok ? 'text-editorial-title' : 'text-danger'
                      }`}
                    >
                      {backupNotice.text}
                    </p>
                  )}

                  <p className="mt-3 pt-2.5 border-t border-border-subtle text-[11px] text-editorial-faint leading-relaxed">
                    Simpan berkas JSON untuk memindahkan rak bukumu antar perangkat.
                  </p>
                </motion.div>
              ) : view === 'about' ? (
                <motion.div
                  key="about"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, x: 8 }}
                  transition={{ duration: 0.15, ease: EASE_OUT }}
                  className="p-3.5"
                >
                  <button
                    type="button"
                    onClick={() => setView('main')}
                    className="inline-flex items-center gap-1 text-[11px] text-editorial-muted hover:text-editorial-title transition-colors mb-2.5"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Kembali</span>
                  </button>

                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2">
                      <LlunoriMark className="w-4 h-4 text-editorial-title" />
                      <span className="text-[13px] font-semibold tracking-[-0.02em] text-editorial-title">
                        Llunori
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-editorial-muted">v2.0</span>
                  </div>

                  <p className="text-[11px] text-editorial-title/90 mt-2 leading-snug">
                    Penanda tenang untuk tiap rilis baru.
                  </p>
                  <p className="text-[11px] text-editorial-muted mt-1.5 leading-relaxed">
                    Pelacak rilis resmi manga &amp; light novel Indonesia dari Elex Media, m&amp;c!,
                    dan Phoenix Gramedia.
                  </p>

                  <div className="mt-3 pt-2.5 border-t border-border-subtle space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-editorial-faint">Data</span>
                      <span className="font-mono text-[10px] text-editorial-muted">
                        Gramedia · KKI · MU
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-editorial-faint">Penyimpanan</span>
                      <span className="font-mono text-[10px] text-editorial-muted">
                        Lokal di perangkat
                      </span>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="main"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, x: -8 }}
                  transition={{ duration: 0.15, ease: EASE_OUT }}
                >
                  {/* 1. Compact Identity Block */}
                  <div className="p-3 border-b border-border-subtle">
                    {isSignedIn && profile ? (
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 shrink-0 rounded-lg bg-surface-raised border border-border-medium font-mono font-semibold text-[11px] text-editorial-title flex items-center justify-center">
                          {profileInitials(profile.name)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-semibold text-editorial-title truncate leading-tight">
                            {profile.name}
                          </p>
                          <p className="text-[11px] text-editorial-muted truncate mt-0.5 leading-tight">
                            {profile.tag || 'Kolektor lokal'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={openProfileForm}
                          aria-label="Ubah profil"
                          title="Ubah profil"
                          className="w-7 h-7 shrink-0 rounded-md flex items-center justify-center text-editorial-muted hover:text-editorial-title hover:bg-surface-raised transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 shrink-0 rounded-lg bg-surface-raised border border-border-subtle flex items-center justify-center text-editorial-muted">
                            <User className="w-3.5 h-3.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[12.5px] font-semibold text-editorial-title leading-tight">
                              Kolektor Lokal
                            </p>
                            <p className="text-[11px] text-editorial-muted mt-0.5 leading-tight">
                              Tersimpan di perangkat
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={openProfileForm}
                          className="w-full h-8 rounded-lg bg-accent text-accent-fg text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-[opacity,transform]"
                        >
                          Buat Profil Lokal
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 2. Useful Shortcuts */}
                  <div className="p-1.5 border-b border-border-subtle space-y-0.5">
                    <Link
                      href="/library?tab=owned"
                      role="menuitem"
                      onClick={close}
                      className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-editorial-body hover:text-editorial-title hover:bg-surface-raised transition-colors duration-150"
                    >
                      <BookMarked className="w-3.5 h-3.5 text-editorial-muted shrink-0" />
                      <span className="flex-1 text-[12.5px] font-medium text-editorial-title truncate">
                        Koleksi
                      </span>
                      <span className="font-mono text-[11px] text-editorial-muted tabular-nums">
                        {ownedCount}
                      </span>
                    </Link>

                    <Link
                      href="/library?tab=wishlist"
                      role="menuitem"
                      onClick={close}
                      className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-editorial-body hover:text-editorial-title hover:bg-surface-raised transition-colors duration-150"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-editorial-muted shrink-0" />
                      <span className="flex-1 text-[12.5px] font-medium text-editorial-title truncate">
                        Wishlist
                      </span>
                      <span className="font-mono text-[11px] text-editorial-muted tabular-nums">
                        {wishlistCount}
                      </span>
                    </Link>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setBackupNotice(null);
                        setView('backup');
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-editorial-body hover:text-editorial-title hover:bg-surface-raised transition-colors duration-150"
                    >
                      <Database className="w-3.5 h-3.5 text-editorial-muted shrink-0" />
                      <span className="flex-1 text-[12.5px] font-medium text-editorial-title truncate">
                        Cadangan Data
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-editorial-faint shrink-0" />
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => setView('about')}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-editorial-body hover:text-editorial-title hover:bg-surface-raised transition-colors duration-150"
                    >
                      <Info className="w-3.5 h-3.5 text-editorial-muted shrink-0" />
                      <span className="flex-1 text-[12.5px] font-medium text-editorial-title truncate">
                        Tentang Llunori
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-editorial-faint shrink-0" />
                    </button>
                  </div>

                  {/* 3. Theme Row (compact inline toggle) */}
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-[11.5px] text-editorial-muted">Tema</span>
                    <SegmentedTabs
                      ariaLabel="Mode tampilan"
                      variant="surface"
                      layout="inline"
                      value={mounted ? theme : 'dark'}
                      onChange={(mode) => setTheme(mode)}
                      className="p-0.5 bg-surface-sunken"
                      buttonClassName="py-1 px-2 text-[11px]"
                      options={[
                        { value: 'dark', label: 'Gelap', icon: <Moon className="w-3 h-3" /> },
                        { value: 'light', label: 'Terang', icon: <Sun className="w-3 h-3" /> },
                      ]}
                    />
                  </div>

                  {/* 4. Sign out footer (only when signed in) */}
                  {isSignedIn && (
                    <div className="p-1.5 border-t border-border-subtle">
                      <button
                        type="button"
                        onClick={() => {
                          signOut();
                          close();
                        }}
                        className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-editorial-muted hover:text-danger hover:bg-danger/10 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Keluar dari Profil</span>
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

import {Bell, LogIn, Search} from 'lucide-react';
import {VerifiedBadge} from './VerifiedBadge';
import {resolveAvatarFilterClass, resolveAvatarSrc} from '../lib/avatars';
import {RARITY_META, getAvatarItemById, isValidRarity} from '../lib/gacha';
import type {ActiveRoute, LevelProgress, PrimaryTab, RarityTier, UserProfile} from '../types/anime';

interface TopHeaderProps {
  profile: UserProfile;
  localAvatarDataUrl?: string;
  levelInfo: LevelProgress;
  isAuthenticated: boolean;
  currentTab?: PrimaryTab;
  unreadCount: number;
  onNavigate: (route: ActiveRoute) => void;
  onOpenNotifications: () => void;
  onOpenAuth: () => void;
}

export function TopHeader({
  profile,
  localAvatarDataUrl,
  levelInfo,
  isAuthenticated,
  currentTab,
  unreadCount,
  onNavigate,
  onOpenNotifications,
  onOpenAuth,
}: TopHeaderProps) {
  const initial = profile.name.trim().charAt(0).toUpperCase() || 'K';
  const avatarSrc = resolveAvatarSrc({
    avatarId: profile.avatarId,
    avatarUrl: profile.avatarUrl,
    localAvatarDataUrl,
  });
  const isCustomAvatar = Boolean(localAvatarDataUrl || profile.avatarUrl);
  const avatarFilterClass = !isCustomAvatar ? resolveAvatarFilterClass(profile.avatarId) : '';
  const avatarRarity: RarityTier = isValidRarity(profile.avatarRarity)
    ? profile.avatarRarity
    : getAvatarItemById(profile.avatarId)?.rarity || 'Normal';
  const avatarRingClass = RARITY_META[avatarRarity].avatarRingClass;

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-white/[0.14] bg-[#0B0B10]/[0.97] shadow-[inset_0_-1px_0_rgba(255,255,255,0.08)]">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Zone 1: Brand */}
        <button
          type="button"
          onClick={() => onNavigate({name: 'tabs', tab: 'beranda'})}
          className="flex min-h-[44px] items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-xl"
        >
          <span
            className={`flex h-8 w-8 items-center justify-center overflow-hidden rounded-full text-xs font-bold text-white ${avatarRingClass} ${
              profile.isPremium
                ? 'bg-gradient-to-br from-sky-400 via-purple-500 to-pink-500'
                : 'bg-gradient-to-br from-orange-400 to-orange-600'
            }`}
          >
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover ${avatarFilterClass}`}
              />
            ) : (
              initial
            )}
          </span>
          <span className="font-display text-base font-bold tracking-tight text-white">
            KuraStream
          </span>
          {profile.isPremium && <VerifiedBadge size="sm" />}
        </button>

        {/* Zone 2: Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
          <button
            type="button"
            onClick={() => onNavigate({name: 'tabs', tab: 'beranda'})}
            className={`min-h-[44px] whitespace-nowrap shrink-0 transition-colors hover:text-white ${
              currentTab === 'beranda' ? 'text-orange-400 font-semibold' : ''
            }`}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => onNavigate({name: 'tabs', tab: 'katalog'})}
            className={`min-h-[44px] whitespace-nowrap shrink-0 transition-colors hover:text-white ${
              currentTab === 'katalog' ? 'text-orange-400 font-semibold' : ''
            }`}
          >
            Katalog Anime
          </button>
          <button
            type="button"
            onClick={() => onNavigate({name: 'tabs', tab: 'chat'})}
            className={`min-h-[44px] whitespace-nowrap shrink-0 transition-colors hover:text-white ${
              currentTab === 'chat' ? 'text-orange-400 font-semibold' : ''
            }`}
          >
            Chat Global
          </button>
          <button
            type="button"
            onClick={() => onNavigate({name: 'tabs', tab: 'koleksi'})}
            className={`min-h-[44px] whitespace-nowrap shrink-0 transition-colors hover:text-white ${
              currentTab === 'koleksi' ? 'text-orange-400 font-semibold' : ''
            }`}
          >
            Koleksi
          </button>
          <button
            type="button"
            onClick={() => onNavigate({name: 'tabs', tab: 'profil'})}
            className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors hover:text-white ${
              currentTab === 'profil' ? 'text-orange-400 font-semibold' : ''
            }`}
          >
            <span>
              {levelInfo.rank} (Lv.{levelInfo.level})
            </span>
            {profile.isPremium && <VerifiedBadge size="sm" />}
          </button>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate({name: 'search'})}
            aria-label="Cari Anime"
            className="liquid-glass-subtle hidden sm:flex h-10 items-center gap-2 rounded-full px-4 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.14] whitespace-nowrap shrink-0"
          >
            <Search className="h-3.5 w-3.5 text-orange-400" />
            <span>Cari Anime</span>
          </button>

          {!isAuthenticated ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="liquid-glass-orange flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold text-white whitespace-nowrap shrink-0"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Masuk</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate({name: 'tabs', tab: 'profil'})}
              className="liquid-glass-subtle hidden sm:flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-zinc-100 whitespace-nowrap shrink-0"
            >
              <span className={profile.isPremium ? 'galaxy-name-text font-bold' : 'font-semibold text-white'}>
                {profile.name}
              </span>
              {profile.isPremium && <VerifiedBadge size="sm" />}
              <span className="font-mono text-zinc-400">#{profile.memberId}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Notifikasi Rilis Terbaru"
            className="liquid-glass-subtle relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-zinc-200 transition-colors hover:bg-white/[0.14]"
          >
            <Bell className="h-4.5 w-4.5" />
            {unreadCount > 0 && (
              <span className="absolute right-2.5 top-2.5 flex h-2 w-2 rounded-full bg-orange-500" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

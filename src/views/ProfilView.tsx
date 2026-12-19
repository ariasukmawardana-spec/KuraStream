import {useRef, useState} from 'react';
import {
  Bookmark,
  Calendar,
  Camera,
  Check,
  Clock,
  Coins,
  Crown,
  Edit3,
  Film,
  Gamepad2,
  ListFilter,
  Lock,
  LogIn,
  LogOut,
  Search,
  Settings,
  Shield,
  Sparkles,
  Trophy,
  Upload,
} from 'lucide-react';
import {AdminPaymentPanel} from '../components/AdminPaymentPanel';
import {AnimePoster} from '../components/AnimePoster';
import {GachaPanel} from '../components/GachaPanel';
import {PWAInstallButton} from '../components/PWAInstallButton';
import {
  BannerSettingsPanel,
  ProfileBanner,
  type BannerUpdatePayload,
} from '../components/ProfileBanner';
import {VerifiedBadge} from '../components/VerifiedBadge';
import {RANK_TIERS, formatWatchDuration} from '../hooks/useAppStore';
import {resolveAvatarFilterClass, resolveAvatarSrc} from '../lib/avatars';
import {
  GACHA_AVATARS,
  POINTS_PER_WATCH_BLOCK,
  RARITY_META,
  SPIN_COST,
  STARTER_AVATAR_ID,
  STARTER_BANNER_ID,
  WATCH_SECONDS_PER_POINT_BLOCK,
  formatPointTimer,
  getAvatarItemById,
  isValidRarity,
  type GachaAvatarItem,
  type GachaBannerItem,
  type GachaRollResult,
} from '../lib/gacha';
import {DANA_NUMBER, formatShortDate} from '../lib/paymentConfig';
import type {
  ActiveRoute,
  HomeAnimeItem,
  LevelProgress,
  RarityTier,
  SavedAnime,
  UserProfile,
  WatchHistoryItem,
} from '../types/anime';

interface ProfilViewProps {
  profile: UserProfile;
  localAvatarDataUrl: string;
  levelInfo: LevelProgress;
  myCommentCount: number;
  isAuthenticated: boolean;
  isAdmin?: boolean;
  bookmarks: SavedAnime[];
  history: WatchHistoryItem[];
  episodeChoices: HomeAnimeItem[];
  onUpdateName: (name: string) => void;
  onUpdateBanner: (update: BannerUpdatePayload) => void;
  onUpdateAvatar: (update: {
    avatarId?: string;
    avatarUrl?: string;
    avatarRarity?: RarityTier;
    localAvatarDataUrl?: string;
  }) => void;
  onSpinGacha: () => GachaRollResult | null;
  onOpenPremiumModal: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onNavigate: (route: ActiveRoute) => void;
  onOpenMinigame: () => void;
}

export function ProfilView({
  profile,
  localAvatarDataUrl,
  levelInfo,
  myCommentCount,
  isAuthenticated,
  isAdmin = false,
  bookmarks,
  history,
  episodeChoices,
  onUpdateName,
  onUpdateBanner,
  onUpdateAvatar,
  onSpinGacha,
  onOpenPremiumModal,
  onOpenAuth,
  onSignOut,
  onNavigate,
  onOpenMinigame,
}: ProfilViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'gacha' | 'koleksi' | 'profil'>('gacha');
  const [koleksiFilter, setKoleksiFilter] = useState<'favorit' | 'riwayat'>('favorit');
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [avatarUrlInput, setAvatarUrlInput] = useState(profile.avatarUrl || '');
  const [avatarBroken, setAvatarBroken] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const settingsRef = useRef<HTMLDivElement | null>(null);
  const avatarSectionRef = useRef<HTMLDivElement | null>(null);

  const openSettings = (focusAvatar = false) => {
    setActiveSubTab('profil');
    if (focusAvatar) {
      setAvatarUrlInput(profile.avatarUrl || '');
      setShowAvatarPicker(true);
    }
    requestAnimationFrame(() => {
      const target = focusAvatar ? avatarSectionRef.current : settingsRef.current;
      target?.scrollIntoView({behavior: 'smooth', block: 'start'});
    });
  };

  const ownedAvatars = new Set([STARTER_AVATAR_ID, ...(profile.unlockedAvatars || [])]);
  const ownedBanners = profile.unlockedBanners || [STARTER_BANNER_ID];
  const points = Math.max(0, Math.floor(profile.points || 0));
  const pointWatchSeconds = Math.max(0, Math.floor(profile.pointWatchSeconds || 0));
  const pointPct = Math.min(
    100,
    Math.round((pointWatchSeconds / WATCH_SECONDS_PER_POINT_BLOCK) * 100),
  );
  const totalMinutes = Math.floor(profile.watchSeconds / 60);

  const activeAvatarItem = getAvatarItemById(profile.avatarId);
  const avatarRarity: RarityTier = isValidRarity(profile.avatarRarity)
    ? profile.avatarRarity
    : activeAvatarItem?.rarity || 'Normal';
  const avatarRarityMeta = RARITY_META[avatarRarity];
  const isCustomAvatar = Boolean(localAvatarDataUrl || profile.avatarUrl);
  const avatarFilterClass = !isCustomAvatar ? resolveAvatarFilterClass(profile.avatarId) : '';

  const avatarSrc = !avatarBroken
    ? resolveAvatarSrc({
        avatarId: profile.avatarId,
        avatarUrl: profile.avatarUrl,
        localAvatarDataUrl,
      })
    : undefined;

  const isEpisodeBannerActive = Boolean(profile.isPremium && profile.bannerEpisodeSlug);

  const saveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput.trim()) onUpdateName(nameInput);
    setEditing(false);
  };

  const handleAvatarUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = avatarUrlInput.trim();
    if (cleaned && !/^https?:\/\//i.test(cleaned)) return;
    setAvatarBroken(false);
    onUpdateAvatar({
      avatarId: '',
      avatarUrl: cleaned,
      avatarRarity: 'Normal',
      localAvatarDataUrl: '',
    });
    setShowAvatarPicker(false);
  };

  const handleLocalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 200;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        setAvatarBroken(false);
        onUpdateAvatar({
          avatarId: '',
          avatarUrl: '',
          avatarRarity: 'Normal',
          localAvatarDataUrl: dataUrl,
        });
        setShowAvatarPicker(false);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleEquipGachaAvatar = (item: GachaAvatarItem) => {
    setAvatarBroken(false);
    onUpdateAvatar({
      avatarId: item.id,
      avatarRarity: item.rarity,
      avatarUrl: '',
      localAvatarDataUrl: '',
    });
  };

  const handleEquipGachaBanner = (item: GachaBannerItem) => {
    onUpdateBanner({
      bannerId: item.id,
      bannerRarity: item.rarity,
      customBannerUrl: undefined,
      bannerEpisodeSlug: undefined,
      bannerEpisodeTitle: undefined,
      bannerPoster: undefined,
    });
  };

  const shortcuts: Array<{
    label: string;
    Icon: typeof Bookmark;
    onClick: () => void;
  }> = [
    {label: 'Koleksi', Icon: Bookmark, onClick: () => onNavigate({name: 'tabs', tab: 'koleksi'})},
    {label: 'Riwayat', Icon: Clock, onClick: () => onNavigate({name: 'tabs', tab: 'koleksi'})},
    {label: 'Katalog A-Z', Icon: Film, onClick: () => onNavigate({name: 'tabs', tab: 'katalog'})},
    {
      label: 'Genre Action',
      Icon: ListFilter,
      onClick: () => onNavigate({name: 'catalog', initialGenre: 'Action'}),
    },
    {
      label: 'Genre Isekai',
      Icon: Sparkles,
      onClick: () => onNavigate({name: 'catalog', initialGenre: 'Isekai'}),
    },
    {label: 'Pencarian', Icon: Search, onClick: () => onNavigate({name: 'search'})},
    {label: 'Jadwal', Icon: Calendar, onClick: () => onNavigate({name: 'tabs', tab: 'beranda'})},
    {label: 'Minigame', Icon: Gamepad2, onClick: onOpenMinigame},
  ];

  return (
    <div className="space-y-4 pb-28 pt-3">
      {/* Banner Header with Top-Right Rarity Pill */}
      <ProfileBanner
        bannerId={profile.bannerId}
        bannerRarity={profile.bannerRarity}
        customBannerUrl={profile.customBannerUrl}
        bannerEpisodeSlug={profile.bannerEpisodeSlug}
        bannerEpisodeTitle={profile.bannerEpisodeTitle}
        bannerPoster={profile.bannerPoster}
        isPremium={profile.isPremium}
      />

      {/* Overlapping Circular Avatar with Rarity Frame + Centered Identity */}
      <div className="-mt-14 relative z-10 flex flex-col items-center text-center">
        <div className="relative">
          <button
            type="button"
            onClick={() => openSettings(true)}
            aria-label="Ganti Foto Profil di Pengaturan"
            className={`flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-[#07070B] font-display text-3xl font-extrabold text-white transition-transform hover:scale-105 active:scale-95 ${avatarRarityMeta.avatarRingClass} ${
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
                onError={() => setAvatarBroken(true)}
                className={`h-full w-full object-cover ${avatarFilterClass}`}
              />
            ) : (
              profile.name.trim().charAt(0).toUpperCase() || 'A'
            )}
          </button>

          {/* Compact Rarity Tag beneath avatar */}
          <span
            className={`absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-2 py-0.5 text-[9px] font-extrabold ${avatarRarityMeta.badgeClass}`}
          >
            {avatarRarityMeta.label}
          </span>

          <button
            type="button"
            onClick={() => openSettings(true)}
            aria-label="Ubah Foto Profil di Pengaturan"
            className="liquid-glass-pill absolute bottom-0 -right-1 flex h-7 w-7 items-center justify-center rounded-full text-white"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Name + Verified Badge + #ID */}
        {editing ? (
          <form onSubmit={saveName} className="mt-5 flex items-center gap-2">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="liquid-glass-subtle rounded-xl px-3 py-1.5 text-center text-sm font-semibold text-white focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              aria-label="Simpan Nama"
              className="liquid-glass-orange flex h-9 w-9 items-center justify-center rounded-xl text-white"
            >
              <Check className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
            <h1
              className={`font-display text-xl sm:text-2xl font-extrabold tracking-tight ${
                profile.isPremium ? 'galaxy-name-text' : 'text-white'
              }`}
            >
              {profile.name}
            </h1>
            {profile.isPremium && <VerifiedBadge size="lg" />}
            <span className="font-mono text-xs font-bold text-zinc-400">
              #{profile.memberId}
            </span>
            <button
              type="button"
              onClick={() => {
                setNameInput(profile.name);
                setEditing(true);
              }}
              aria-label="Ubah Nama Profil"
              className="liquid-glass-subtle flex h-6 w-6 items-center justify-center rounded-full text-zinc-300 hover:text-white"
            >
              <Edit3 className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Glowing Level & Rank Badge — echoing reference video */}
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-extrabold shadow-md ${levelInfo.rankTier.badgeClass}`}
          >
            <Shield className="h-3.5 w-3.5" />
            Lvl {levelInfo.level} · {levelInfo.rank}
          </span>
          {profile.username && (
            <span className="font-mono text-[11px] text-zinc-400">@{profile.username}</span>
          )}
        </div>
        {/* Quick Action Buttons: Pengaturan & Premium */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => openSettings(false)}
            className="liquid-glass-subtle inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-4 text-xs font-bold text-white transition-colors hover:bg-white/[0.14]"
          >
            <Settings className="h-3.5 w-3.5 text-sky-300" />
            Pengaturan
          </button>

          <button
            type="button"
            onClick={onOpenPremiumModal}
            className={
              profile.isPremium
                ? 'inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-amber-300/45 bg-amber-400/20 px-4 text-xs font-bold text-amber-100'
                : 'inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-amber-400 px-4 text-xs font-extrabold text-zinc-950 transition-colors hover:bg-amber-300'
            }
          >
            <Crown className="h-3.5 w-3.5" />
            {profile.isPremium ? 'VIP Aktif' : 'Premium · Rp 5rb/mgg'}
          </button>
        </div>
      </div>

      {/* 4-Column Stats Row — matching reference video */}
      <div className="liquid-glass-subtle grid grid-cols-4 gap-2 rounded-2xl px-2 py-3.5 text-center tabular-nums">
        <div>
          <div className="font-display text-lg font-extrabold text-white">{myCommentCount}</div>
          <div className="text-[11px] text-zinc-400">komentar</div>
        </div>
        <div>
          <div className="font-display text-lg font-extrabold text-white">{bookmarks.length}</div>
          <div className="text-[11px] text-zinc-400">favorit</div>
        </div>
        <div>
          <div className="font-display text-lg font-extrabold text-white">{history.length}</div>
          <div className="text-[11px] text-zinc-400">riwayat</div>
        </div>
        <div>
          <div className="font-display text-lg font-extrabold text-white">{totalMinutes}</div>
          <div className="text-[11px] text-zinc-400">menit</div>
        </div>
      </div>

      {/* Poin & Quick Spin CTA Strip */}
      <div className="liquid-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
        <div className="min-w-[190px] flex-1">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-200">
              <Coins className="h-4 w-4" />
              {points} Poin Gacha
            </span>
            <span className="font-mono text-[11px] text-zinc-300 tabular-nums">
              {formatPointTimer(pointWatchSeconds)} / 5:00 (+{POINTS_PER_WATCH_BLOCK})
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.1]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 transition-all duration-500"
              style={{width: `${Math.max(2, pointPct)}%`}}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveSubTab('gacha')}
          className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-4 text-xs font-extrabold text-white shadow-[0_6px_20px_rgba(249,115,22,0.45)] transition-transform active:scale-95"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Spin ({SPIN_COST})
        </button>
      </div>

      {/* Clean Underlined Sub-Tabs */}
      <div ref={settingsRef} className="flex items-center border-b border-white/[0.1] scroll-mt-16">
        {[
          {id: 'gacha' as const, label: 'Gacha', Icon: Sparkles},
          {id: 'koleksi' as const, label: 'Favorit', Icon: Bookmark},
          {id: 'profil' as const, label: 'Pengaturan', Icon: Settings},
        ].map(({id, label, Icon}) => {
          const active = activeSubTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSubTab(id)}
              className={`relative flex flex-1 items-center justify-center gap-1.5 py-3 text-xs sm:text-sm font-bold transition-colors ${
                active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
              {active && (
                <span className="absolute bottom-0 left-1/4 right-1/4 h-0.5 rounded-full bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.85)]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Gacha & Inventory */}
      {activeSubTab === 'gacha' && (
        <GachaPanel
          points={points}
          pointWatchSeconds={pointWatchSeconds}
          unlockedAvatars={profile.unlockedAvatars || [STARTER_AVATAR_ID]}
          unlockedBanners={ownedBanners}
          activeAvatarId={profile.avatarId}
          activeBannerId={profile.bannerId}
          isEpisodeBannerActive={isEpisodeBannerActive}
          onSpin={onSpinGacha}
          onEquipAvatar={handleEquipGachaAvatar}
          onEquipBanner={handleEquipGachaBanner}
        />
      )}

      {/* Tab 2: Favorit & Riwayat */}
      {activeSubTab === 'koleksi' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setKoleksiFilter('favorit')}
              className={`min-h-[36px] rounded-full px-4 text-xs font-bold ${
                koleksiFilter === 'favorit'
                  ? 'liquid-glass-orange text-white'
                  : 'liquid-glass-subtle text-zinc-300'
              }`}
            >
              Favorit ({bookmarks.length})
            </button>
            <button
              type="button"
              onClick={() => setKoleksiFilter('riwayat')}
              className={`min-h-[36px] rounded-full px-4 text-xs font-bold ${
                koleksiFilter === 'riwayat'
                  ? 'liquid-glass-orange text-white'
                  : 'liquid-glass-subtle text-zinc-300'
              }`}
            >
              Riwayat ({history.length})
            </button>
          </div>

          {koleksiFilter === 'favorit' ? (
            bookmarks.length === 0 ? (
              <p className="liquid-glass-subtle rounded-2xl py-8 text-center text-xs text-zinc-400">
                Belum ada anime favorit. Simpan anime saat menjelajahi katalog.
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                {bookmarks.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() =>
                      onNavigate({
                        name: 'detail',
                        slug: item.slug,
                        hintPoster: item.poster,
                        hintTitle: item.title,
                      })
                    }
                    className="group text-left"
                  >
                    <div className="aspect-[3/4] overflow-hidden rounded-xl border border-white/10 bg-zinc-900">
                      <AnimePoster
                        src={item.poster}
                        alt={item.title}
                        className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[11px] font-semibold text-zinc-200 group-hover:text-orange-400">
                      {item.title}
                    </p>
                  </button>
                ))}
              </div>
            )
          ) : history.length === 0 ? (
            <p className="liquid-glass-subtle rounded-2xl py-8 text-center text-xs text-zinc-400">
              Belum ada riwayat tontonan. Tonton anime 5 menit untuk mendapat +50 Poin!
            </p>
          ) : (
            <div className="space-y-2">
              {history.slice(0, 20).map((item) => (
                <button
                  key={item.episodeSlug}
                  type="button"
                  onClick={() =>
                    onNavigate({
                      name: 'watch',
                      episodeSlug: item.episodeSlug,
                      animeSlug: item.animeSlug,
                      hintPoster: item.poster,
                    })
                  }
                  className="liquid-glass-subtle flex w-full items-center gap-3 rounded-2xl p-2.5 text-left hover:border-orange-400/40"
                >
                  <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-zinc-900">
                    <AnimePoster src={item.poster} alt={item.animeTitle} className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-white">{item.animeTitle}</p>
                    <p className="truncate text-[11px] text-orange-300">
                      Episode {item.episodeNumber}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Pengaturan (Premium, Ganti Foto, Ganti Banner, Akun, Rank & APK) */}
      {activeSubTab === 'profil' && (
        <div className="space-y-4">
          {/* 1. Premium Card — diletakkan paling atas di Pengaturan agar mudah ditemukan */}
          <div className="liquid-glass relative overflow-hidden rounded-3xl border border-amber-300/35 bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-amber-600/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-400/25 text-amber-200 border border-amber-300/40">
                  <Crown className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-display text-sm font-bold text-amber-100">
                      {profile.isPremium ? 'KuraStream Premium Aktif' : 'KuraStream Premium'}
                    </p>
                    {profile.isPremium ? (
                      <VerifiedBadge size="sm" />
                    ) : (
                      <span className="rounded-full border border-amber-300/40 bg-amber-400/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                        Rp 5.000 / minggu
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-200">
                    {profile.isPremium && profile.premiumUntil
                      ? `Aktif sampai ${formatShortDate(profile.premiumUntil)} · Transfer DANA ${DANA_NUMBER} untuk perpanjang`
                      : `Bayar via DANA ${DANA_NUMBER} · Klip episode asli, nama galaxy, VIP & Centang Biru`}
                  </p>
                </div>
              </div>
              {profile.isPremium ? (
                <button
                  type="button"
                  onClick={onOpenPremiumModal}
                  className="liquid-glass-subtle inline-flex min-h-[38px] shrink-0 items-center rounded-full px-4 text-xs font-bold text-amber-200"
                >
                  Perpanjang
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenPremiumModal}
                  className="min-h-[40px] shrink-0 rounded-full bg-amber-400 px-4 py-1.5 text-xs font-bold text-zinc-950 transition-colors hover:bg-amber-300"
                >
                  Beli Rp 5.000 (DANA)
                </button>
              )}
            </div>
          </div>

          {/* 1b. Panel Admin — hanya tampil untuk email pemilik (aria.sukmawardana@gmail.com) */}
          {isAdmin && <AdminPaymentPanel />}

          {/* 2. Ganti Foto Profil — langsung di dalam tab Pengaturan */}
          <div ref={avatarSectionRef} className="liquid-glass rounded-3xl p-4 sm:p-5 space-y-3 scroll-mt-16">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-white">Ganti Foto Profil</h3>
                <p className="text-[11px] text-zinc-400">
                  Pilih karakter anime dari gacha, unggah dari galeri, atau tempel link HTTPS.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAvatarUrlInput(profile.avatarUrl || '');
                  setShowAvatarPicker((v) => !v);
                }}
                className="liquid-glass-subtle inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-white hover:bg-white/[0.12]"
              >
                <Camera className="h-3.5 w-3.5 text-orange-300" />
                {showAvatarPicker ? 'Tutup' : 'Pilih Foto'}
              </button>
            </div>

            {showAvatarPicker && (
              <div className="space-y-3 border-t border-white/10 pt-3">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarBroken(false);
                      onUpdateAvatar({
                        avatarId: '',
                        avatarUrl: '',
                        avatarRarity: 'Normal',
                        localAvatarDataUrl: '',
                      });
                    }}
                    className="text-[11px] font-semibold text-zinc-400 hover:text-white"
                  >
                    Reset ke Inisial
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {GACHA_AVATARS.map((preset) => {
                    const owned = ownedAvatars.has(preset.id);
                    const selected =
                      !localAvatarDataUrl && !profile.avatarUrl && profile.avatarId === preset.id;
                    const meta = RARITY_META[preset.rarity];
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          if (!owned) {
                            setActiveSubTab('gacha');
                            return;
                          }
                          handleEquipGachaAvatar(preset);
                        }}
                        className={`relative flex flex-col items-center gap-1 rounded-2xl border p-2.5 transition-all ${
                          selected
                            ? `${meta.cardBorderClass} bg-white/[0.12] ring-2 ring-orange-400/70`
                            : `${meta.cardBorderClass} bg-white/[0.04] hover:bg-white/[0.08]`
                        }`}
                      >
                        <span
                          className={`absolute right-1.5 top-1.5 rounded-full border px-1.5 py-0.5 text-[8px] font-bold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <div
                          className={`relative mt-2 h-12 w-12 overflow-hidden rounded-full ${
                            owned ? meta.avatarRingClass : 'ring-1 ring-white/10'
                          }`}
                        >
                          <img
                            src={preset.imageSrc}
                            alt={preset.name}
                            referrerPolicy="no-referrer"
                            className={`h-full w-full object-cover ${preset.filterClass} ${
                              owned ? '' : 'grayscale opacity-50'
                            }`}
                          />
                          {!owned && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                              <Lock className="h-3.5 w-3.5 text-zinc-200" />
                            </div>
                          )}
                        </div>
                        <span className="truncate max-w-full text-[11px] font-semibold text-zinc-100">
                          {preset.name}
                        </span>
                        {!owned && (
                          <span className="text-[9px] text-amber-300">Buka di Gacha</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLocalFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="liquid-glass-subtle inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white hover:bg-white/[0.12]"
                  >
                    <Upload className="h-3.5 w-3.5 text-orange-300" />
                    Pilih Foto dari Galeri
                  </button>
                  <span className="text-[10px] text-zinc-400">
                    Gunakan link HTTPS agar foto kustom tampil di komentar publik.
                  </span>
                </div>

                <form onSubmit={handleAvatarUrlSubmit} className="flex items-center gap-2">
                  <input
                    type="url"
                    value={avatarUrlInput}
                    onChange={(e) => setAvatarUrlInput(e.target.value)}
                    placeholder="Atau tempel link gambar HTTPS (contoh: https://...)"
                    className="liquid-glass-subtle min-h-[38px] flex-1 rounded-xl px-3 text-xs text-white placeholder-zinc-400 focus:border-sky-400/50 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="liquid-glass-orange min-h-[38px] shrink-0 rounded-xl px-3.5 text-xs font-semibold text-white"
                  >
                    Simpan
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* 3. Ganti Banner Profil — langsung di dalam tab Pengaturan */}
          <BannerSettingsPanel
            bannerId={profile.bannerId}
            customBannerUrl={profile.customBannerUrl}
            bannerEpisodeSlug={profile.bannerEpisodeSlug}
            episodeChoices={episodeChoices}
            unlockedBanners={ownedBanners}
            isPremium={profile.isPremium}
            onSelectBanner={onUpdateBanner}
            onRequirePremium={onOpenPremiumModal}
            onOpenGacha={() => setActiveSubTab('gacha')}
          />

          {/* Account Login / Status Card */}
          <div className="liquid-glass rounded-3xl p-4 sm:p-5">
            {isAuthenticated ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Akun Terhubung ({profile.provider === 'username' ? 'Username' : 'Google'})
                  </p>
                  <p className="text-xs text-zinc-300">
                    ID Member permanen:{' '}
                    <strong className="font-mono text-orange-300">#{profile.memberId}</strong>
                    {profile.username ? ` · @${profile.username}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="liquid-glass-subtle flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display text-sm font-bold text-white">Masuk / Daftar Akun</p>
                  <p className="mt-0.5 text-xs text-zinc-300">
                    Login Google atau Username untuk mendapat ID mulai dari{' '}
                    <span className="font-mono font-bold text-orange-300">#1</span> &amp; simpan
                    poin gacha.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="liquid-glass-orange flex min-h-[42px] shrink-0 items-center gap-2 rounded-full px-5 text-xs font-bold text-white"
                >
                  <LogIn className="h-4 w-4" />
                  Masuk / Daftar
                </button>
              </div>
            )}
          </div>

          <PWAInstallButton />

          {/* Watch-Time Level & Warrior-to-Immortal Rank Card */}
          <div className="liquid-glass rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="liquid-glass-orange flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-white">
                    Level {levelInfo.level} —{' '}
                    <span className={levelInfo.rankTier.textClass}>{levelInfo.rank}</span>
                  </p>
                  <p className="text-xs text-zinc-300">
                    {levelInfo.nextRankName
                      ? `${levelInfo.levelsToNextRank} level lagi menuju ${levelInfo.nextRankName}`
                      : 'Rank tertinggi tercapai — Apex Immortal!'}
                  </p>
                </div>
              </div>
              <span className="font-mono text-sm font-bold text-orange-300 tabular-nums">
                {levelInfo.progressPercent}%
              </span>
            </div>

            <div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/40 border border-white/15">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${levelInfo.rankTier.barClass} transition-all duration-500`}
                  style={{width: `${Math.max(4, levelInfo.progressPercent)}%`}}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-300 tabular-nums">
                <span>
                  Total Nonton:{' '}
                  <strong className="font-mono text-white">
                    {formatWatchDuration(profile.watchSeconds)}
                  </strong>
                </span>
                <span>
                  Butuh{' '}
                  <strong className="font-mono text-orange-300">
                    {levelInfo.remainingMinutes} mnt
                  </strong>{' '}
                  ke Lv. {levelInfo.level + 1}
                </span>
              </div>
            </div>

            <div className="border-t border-white/10 pt-3">
              <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Jenjang Rank (Warrior → Immortal)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {RANK_TIERS.map((tier) => {
                  const isCurrent = tier.name === levelInfo.rank;
                  const isUnlocked = levelInfo.level >= tier.minLevel;
                  return (
                    <div
                      key={tier.name}
                      className={`rounded-2xl border p-2.5 text-left transition-all ${
                        isCurrent
                          ? `${tier.badgeClass} ring-2 ring-orange-400/60`
                          : isUnlocked
                            ? 'border-white/15 bg-white/[0.06] text-zinc-200'
                            : 'border-white/[0.06] bg-black/25 text-zinc-500'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono opacity-80">
                        <span>{tier.shortLabel}</span>
                        <span>
                          {tier.maxLevel
                            ? `Lv.${tier.minLevel}-${tier.maxLevel}`
                            : `Lv.${tier.minLevel}+`}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate font-display text-xs font-bold">{tier.name}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>


          {/* Shortcut Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {shortcuts.map(({label, Icon, onClick}) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                className="liquid-glass-subtle flex min-h-[78px] flex-col items-center justify-center gap-2 rounded-2xl p-3 text-zinc-100 transition-transform duration-150 hover:border-orange-400/45 hover:text-orange-300 active:scale-95"
              >
                <Icon className="h-5 w-5 text-orange-300" />
                <span className="text-xs font-medium">{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

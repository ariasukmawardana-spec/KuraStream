import {useCallback, useEffect, useState} from 'react';
import {AuthModal} from './components/AuthModal';
import {FloatingBottomNav} from './components/FloatingBottomNav';
import {MinigameModal} from './components/MinigameModal';
import {NotificationSheet} from './components/NotificationSheet';
import {PremiumModal} from './components/PremiumModal';
import {TopHeader} from './components/TopHeader';
import {useAppStore} from './hooks/useAppStore';
import {fetchHomeFeed, fetchSchedule} from './lib/api';
import type {ActiveRoute, HomeAnimeItem, ScheduleDayGroup} from './types/anime';
import {CatalogView} from './views/CatalogView';
import {DetailView} from './views/DetailView';
import {GlobalChatView} from './views/GlobalChatView';
import {HomeView} from './views/HomeView';
import {KoleksiView} from './views/KoleksiView';
import {ProfilView} from './views/ProfilView';
import {SearchView} from './views/SearchView';
import {WatchView} from './views/WatchView';

export default function App() {
  const [routeStack, setRouteStack] = useState<ActiveRoute[]>([{name: 'tabs', tab: 'beranda'}]);
  const currentRoute = routeStack[routeStack.length - 1];

  const [popularToday, setPopularToday] = useState<HomeAnimeItem[]>([]);
  const [latestRelease, setLatestRelease] = useState<HomeAnimeItem[]>([]);
  const [schedule, setSchedule] = useState<ScheduleDayGroup[]>([]);
  const [loadingHome, setLoadingHome] = useState(true);
  const [homeError, setHomeError] = useState<string | null>(null);

  const [showMinigame, setShowMinigame] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  const store = useAppStore();

  const loadInitialData = useCallback(() => {
    setLoadingHome(true);
    setHomeError(null);
    Promise.all([fetchHomeFeed(), fetchSchedule().catch(() => [])])
      .then(([home, sched]) => {
        setPopularToday(home.popularToday || []);
        setLatestRelease(home.latestRelease || []);
        setSchedule(sched || []);
      })
      .catch((err) => {
        setHomeError(err instanceof Error ? err.message : 'Gagal memuat data Wajik45 API');
      })
      .finally(() => setLoadingHome(false));
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const navigate = useCallback((next: ActiveRoute) => {
    window.scrollTo({top: 0, behavior: 'smooth'});
    setRouteStack((prev) => {
      if (next.name === 'tabs') {
        return [next];
      }
      return [...prev, next];
    });
  }, []);

  const goBack = useCallback(() => {
    window.scrollTo({top: 0, behavior: 'smooth'});
    setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{name: 'tabs', tab: 'beranda'}]));
  }, []);

  const activeTab = currentRoute.name === 'tabs' ? currentRoute.tab : undefined;
  const showBottomNav = currentRoute.name === 'tabs';

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#07070B] text-zinc-100">
      {/* Lightweight ambient gradient backdrop (zero CSS blur filters for 60fps mobile) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_8%_4%,rgba(249,115,22,0.16),transparent_36%),radial-gradient(circle_at_94%_26%,rgba(245,158,11,0.11),transparent_34%),radial-gradient(circle_at_45%_96%,rgba(225,29,72,0.1),transparent_40%)]"
      />

      <TopHeader
        profile={store.profile}
        localAvatarDataUrl={store.localAvatarDataUrl}
        levelInfo={store.levelInfo}
        isAuthenticated={store.isAuthenticated}
        currentTab={activeTab}
        unreadCount={latestRelease.length}
        onNavigate={navigate}
        onOpenNotifications={() => setShowNotifications(true)}
        onOpenAuth={store.openAuthModal}
      />

      <main className="relative mx-auto max-w-7xl px-4 sm:px-6">
        {currentRoute.name === 'tabs' && currentRoute.tab === 'beranda' && (
          <HomeView
            popularToday={popularToday}
            latestRelease={latestRelease}
            schedule={schedule}
            history={store.history}
            loading={loadingHome}
            error={homeError}
            onRetry={loadInitialData}
            onNavigate={navigate}
            onOpenMinigame={() => setShowMinigame(true)}
          />
        )}

        {currentRoute.name === 'tabs' && currentRoute.tab === 'katalog' && (
          <CatalogView onBack={goBack} onNavigate={navigate} />
        )}

        {currentRoute.name === 'tabs' && currentRoute.tab === 'chat' && (
          <GlobalChatView
            profile={store.profile}
            localAvatarDataUrl={store.localAvatarDataUrl}
            levelInfo={store.levelInfo}
            isAuthenticated={store.isAuthenticated}
            isAdmin={store.isAdmin}
            onOpenAuth={store.openAuthModal}
          />
        )}

        {currentRoute.name === 'tabs' && currentRoute.tab === 'koleksi' && (
          <KoleksiView
            bookmarks={store.bookmarks}
            history={store.history}
            onRemoveBookmark={store.toggleBookmark}
            onClearHistory={store.clearHistory}
            onNavigate={navigate}
          />
        )}

        {currentRoute.name === 'tabs' && currentRoute.tab === 'profil' && (
          <ProfilView
            profile={store.profile}
            localAvatarDataUrl={store.localAvatarDataUrl}
            levelInfo={store.levelInfo}
            myCommentCount={store.myCommentCount}
            isAuthenticated={store.isAuthenticated}
            isAdmin={store.isAdmin}
            bookmarks={store.bookmarks}
            history={store.history}
            episodeChoices={[...popularToday, ...latestRelease].slice(0, 12)}
            onUpdateName={store.updateProfileName}
            onUpdateBanner={store.updateProfileBanner}
            onUpdateAvatar={store.updateProfileAvatar}
            onSpinGacha={store.spinGacha}
            onOpenPremiumModal={() => setShowPremiumModal(true)}
            onOpenAuth={store.openAuthModal}
            onSignOut={() => void store.signOutUser()}
            onNavigate={navigate}
            onOpenMinigame={() => setShowMinigame(true)}
          />
        )}

        {currentRoute.name === 'catalog' && (
          <CatalogView
            initialGenre={currentRoute.initialGenre}
            onBack={goBack}
            onNavigate={navigate}
          />
        )}

        {currentRoute.name === 'search' && (
          <SearchView
            initialQuery={currentRoute.initialQuery}
            onBack={goBack}
            onNavigate={navigate}
          />
        )}

        {currentRoute.name === 'detail' && (
          <DetailView
            slug={currentRoute.slug}
            hintPoster={currentRoute.hintPoster}
            hintTitle={currentRoute.hintTitle}
            isBookmarked={store.isBookmarked(currentRoute.slug)}
            isPremium={store.profile.isPremium}
            localAvatarDataUrl={store.localAvatarDataUrl}
            history={store.history}
            comments={store.getComments(currentRoute.slug)}
            onWatchComments={store.watchComments}
            onToggleBookmark={store.toggleBookmark}
            onAddComment={(text) => store.addComment(currentRoute.slug, text)}
            onBack={goBack}
            onNavigate={navigate}
          />
        )}

        {currentRoute.name === 'watch' && (
          <WatchView
            episodeSlug={currentRoute.episodeSlug}
            animeSlugHint={currentRoute.animeSlug}
            hintPoster={currentRoute.hintPoster}
            isLiked={store.getEpisodeLikeState(currentRoute.episodeSlug).likedByMe}
            likeCount={store.getEpisodeLikeState(currentRoute.episodeSlug).count}
            isBookmarked={Boolean(
              currentRoute.animeSlug && store.isBookmarked(currentRoute.animeSlug),
            )}
            isPremium={store.profile.isPremium}
            localAvatarDataUrl={store.localAvatarDataUrl}
            watchSeconds={store.profile.watchSeconds}
            points={store.profile.points}
            pointWatchSeconds={store.profile.pointWatchSeconds}
            lastPointsAwardedAt={store.lastPointsAwardedAt}
            levelInfo={store.levelInfo}
            comments={store.getComments(currentRoute.episodeSlug)}
            onWatchComments={store.watchComments}
            onWatchEpisodeLikes={store.watchEpisodeLikes}
            onToggleLike={() => store.toggleLike(currentRoute.episodeSlug)}
            onToggleBookmark={store.toggleBookmark}
            onSetEpisodeBanner={(ep) => {
              if (!store.profile.isPremium) {
                setShowPremiumModal(true);
                return;
              }
              store.updateProfileBanner({
                bannerId: store.profile.bannerId || 'legend-galaxy',
                bannerRarity: 'Legend',
                customBannerUrl: undefined,
                bannerEpisodeSlug: ep.episodeSlug,
                bannerEpisodeTitle: ep.episodeTitle,
                bannerPoster: ep.poster,
              });
            }}
            onRecordWatch={store.recordWatch}
            onAddWatchSeconds={store.addWatchSeconds}
            onAddComment={(text) => store.addComment(currentRoute.episodeSlug, text)}
            onBack={goBack}
            onNavigate={navigate}
          />
        )}
      </main>

      {showBottomNav && activeTab && (
        <FloatingBottomNav activeTab={activeTab} onNavigate={navigate} />
      )}

      <MinigameModal open={showMinigame} onClose={() => setShowMinigame(false)} />

      <NotificationSheet
        open={showNotifications}
        items={latestRelease}
        onClose={() => setShowNotifications(false)}
        onNavigate={navigate}
      />

      <AuthModal
        open={store.authModalOpen}
        onClose={store.closeAuthModal}
      />

      <PremiumModal
        open={showPremiumModal}
        isAuthenticated={store.isAuthenticated}
        profile={store.profile}
        onOpenAuth={store.openAuthModal}
        onClose={() => setShowPremiumModal(false)}
      />
    </div>
  );
}

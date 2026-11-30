import { fetchHomeData } from "@/hooks/actions";
import {
  addSearch,
  getSearches,
  subscribeSearches,
} from "@/hooks/recentSearch";
import {
  AnimeImageProps,
  FeaturedSlideProps,
  RecentAnime,
  SearchEntry,
  TrendingAnime,
} from "@/hooks/types";
import { getUser, updateUsername, User } from "@/hooks/userActions";
import {
  clearWatchlist,
  getWatchlist,
  isInWatchlist,
  subscribeWatchlist,
  toggleWatchlist,
} from "@/hooks/watchActions";
import { Ionicons } from "@expo/vector-icons";
import { NavigationBar } from "expo-navigation-bar";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Modal,
  Platform,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  View,
  ActivityIndicator,
  Share,
} from "react-native";
import { PlayerServer } from "../watch/[id]";
import { ServerId, useServer } from "@/hooks/serverPref";
import { getFanType, peekFanType, FanType, daysUntilRefresh } from "@/hooks/fanType";

type TrendingCardProps = { item: TrendingAnime };
type RecentCardProps = { item: RecentAnime };
type SectionHeadingProps = { title: string; action?: string };

const COLORS = {
  background: "#090A12",
  white: "#F8F7FF",
  muted: "#9294A8",
  purple: "#A78BFA",
  violet: "#7C5CFC",
  cyan: "#83E7F4",
  line: "rgba(255,255,255,0.09)",
};

const initialSliderWidth = Dimensions.get("window").width - 36;

function AnimeImage({ source, style, label = "ADD IMAGE" }: AnimeImageProps) {
  return (
    <View style={[styles.imageFrame, style]}>
      {source ? (
        <Image
          source={source}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          fadeDuration={180}
        />
      ) : (
        <View style={styles.imagePlaceholder}>
          <View style={styles.placeholderIcon}>
            <Text style={styles.placeholderIconText}>＋</Text>
          </View>
          <Text style={styles.placeholderLabel}>{label}</Text>
        </View>
      )}
    </View>
  );
}

function FeaturedSlide({ item, width }: FeaturedSlideProps) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const sync = () => {
      isInWatchlist(item.id).then(setSaved);
    };
    sync();
    return subscribeWatchlist(sync);
  }, [item.id]);

  const onToggle = () => {
    const episodeCount =
      parseInt(String(item.episodes).replace(/\D/g, ""), 10) || 0;
    toggleWatchlist({ ...item, episodeCount });
  };
  return (
    <View style={[styles.heroSlide, { width }]}>
      <AnimeImage
        source={item.image}
        label={item.imageLabel}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.heroScrim} />
      <View style={styles.heroTopRow}>
        <View style={styles.featuredPill}>
          <View style={styles.liveDot} />
          <Text style={styles.featuredText}>FEATURED ANIME</Text>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.bookmarkButton,
            saved && styles.bookmarkButtonSaved,
            pressed && styles.bookmarkButtonPressed,
          ]}
          accessibilityRole="button"
          onPress={onToggle}
          accessibilityLabel={
            saved
              ? `Remove ${item.title} from watchlist`
              : `Add ${item.title} to watchlist`
          }
          accessibilityState={{ selected: saved }}
          accessibilityHint={
            saved
              ? "Removes this anime from My List"
              : "Saves this anime to My List"
          }
        >
          <Ionicons
            name={saved ? "bookmark" : "bookmark-outline"}
            size={14}
            color={saved ? "#FFFFFF" : "#EAE6F7"}
          />
          <Text
            style={[styles.bookmarkLabel, saved && styles.bookmarkLabelSaved]}
          >
            {saved ? "SAVED" : "MY LIST"}
          </Text>
          {saved && <Ionicons name="checkmark" size={12} color="#FFFFFF" />}
        </Pressable>
      </View>
      <View style={styles.heroCopy}>
        <Text style={styles.heroKicker}>{item.kicker}</Text>
        <Text style={styles.heroTitle} numberOfLines={2}>
          {item.title.toUpperCase()}
        </Text>
        <View style={styles.heroMetaRow}>
          <Text style={styles.heroMeta}>{item.year}</Text>
          <Text style={styles.metaDot}>•</Text>
          <Text style={styles.heroMeta}>{item.genre}</Text>
          <Text style={styles.metaDot}>•</Text>
          <Text style={styles.heroMeta}>⭐ {item.rating}</Text>
        </View>
        <View style={styles.heroButtonRow}>
          <Pressable
            onPress={() =>
              router.navigate({
                pathname: `/watch/${item.id}` as any,
              })
            }
            style={styles.watchButton}
            accessibilityRole="button"
          >
            <Text style={styles.watchPlay}>▶</Text>
            <Text style={styles.watchButtonText}>Watch now</Text>
          </Pressable>
          <Text style={styles.heroEpisodes}>{item.episodes}</Text>
        </View>
      </View>
    </View>
  );
}

function SectionHeading({ title, action = "See all" }: SectionHeadingProps) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Pressable accessibilityRole="button" hitSlop={8}>
        {action !== "na" && (
          <Text style={styles.sectionAction}>{action} ›</Text>
        )}
      </Pressable>
    </View>
  );
}

function TrendingCard({ item }: TrendingCardProps) {
  return (
    <Pressable
      style={styles.trendCard}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, rating ${item.rating}`}
      onPress={() => {
        router.navigate({
          pathname: `/watch/${item.id}` as any,
        });
      }}
    >
      <View style={styles.trendPoster}>
        <AnimeImage source={item.image} />
        <View style={styles.posterTag}>
          <Text style={styles.posterTagText}>{item.tag}</Text>
        </View>
        <View style={styles.ratingBadge}>
          <Text style={styles.ratingStar}>★</Text>
          <Text style={styles.ratingText}>{item.rating}</Text>
        </View>
      </View>
      <Text style={styles.cardTitle} numberOfLines={1}>
        {item.title}
      </Text>
      <Text style={styles.cardSubtitle} numberOfLines={1}>
        {item.subtitle}
      </Text>
    </Pressable>
  );
}

function RecentCard({ item }: RecentCardProps) {
  return (
    <Pressable
      style={styles.recentCard}
      accessibilityRole="button"
      onPress={() => {
        router.navigate({
          pathname: `/watch/${item.id}` as any,
          params: {
            ep: item.episode.replace("Episode", ""),
          },
        });
      }}
      accessibilityLabel={`${item.title}, ${item.episode}`}
    >
      <AnimeImage source={item.image} style={styles.recentImage} />
      <View style={styles.recentInfo}>
        <Text style={styles.recentRelease}>{item.release}</Text>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.cardSubtitle} numberOfLines={1}>
          {item.episode}
        </Text>
        <View style={styles.recentProgressTrack}>
          <View style={styles.recentProgressFill} />
        </View>
      </View>
      <Text style={styles.recentArrow}>›</Text>
    </Pressable>
  );
}

type SkeletonBlockProps = {
  style?: import("react-native").StyleProp<import("react-native").ViewStyle>;
};

function SkeletonBlock({ style }: SkeletonBlockProps) {
  return <View style={[styles.skeletonBlock, style]} />;
}

function FeaturedSkeleton({ width }: { width: number }) {
  return (
    <View
      style={[styles.heroSlide, styles.featuredSkeleton, { width }]}
      accessibilityLabel="Loading featured anime"
    >
      <View style={styles.skeletonHeroTop}>
        <SkeletonBlock style={styles.skeletonFeaturedPill} />
        <SkeletonBlock style={styles.skeletonBookmark} />
      </View>
      <View style={styles.skeletonHeroCopy}>
        <SkeletonBlock style={styles.skeletonKicker} />
        <SkeletonBlock style={styles.skeletonHeroTitle} />
        <View style={styles.skeletonMetaRow}>
          <SkeletonBlock style={styles.skeletonMeta} />
          <SkeletonBlock style={styles.skeletonMeta} />
          <SkeletonBlock style={styles.skeletonMetaShort} />
        </View>
        <SkeletonBlock style={styles.skeletonWatchButton} />
      </View>
      <View style={styles.skeletonHeroDots}>
        <SkeletonBlock style={styles.skeletonActiveDot} />
        <SkeletonBlock style={styles.skeletonDot} />
        <SkeletonBlock style={styles.skeletonDot} />
      </View>
    </View>
  );
}

function TrendingSkeletonCard() {
  return (
    <View style={styles.trendCard} accessibilityLabel="Loading trending anime">
      <SkeletonBlock style={styles.skeletonTrendPoster} />
      <SkeletonBlock style={styles.skeletonTrendingTitle} />
      <SkeletonBlock style={styles.skeletonTrendingSubtitle} />
    </View>
  );
}

function RecentSkeletonCard() {
  return (
    <View style={styles.recentCard} accessibilityLabel="Loading recent episode">
      <SkeletonBlock style={styles.skeletonRecentImage} />
      <View style={styles.skeletonRecentInfo}>
        <SkeletonBlock style={styles.skeletonRecentRelease} />
        <SkeletonBlock style={styles.skeletonRecentTitle} />
        <SkeletonBlock style={styles.skeletonRecentSubtitle} />
        <SkeletonBlock style={styles.skeletonRecentProgress} />
      </View>
      <SkeletonBlock style={styles.skeletonRecentArrow} />
    </View>
  );
}

const TRAIT_ICONS = [
  { name: "compass-outline", color: "#C4B5FD" },
  { name: "flash-outline", color: "#83E7F4" },
  { name: "heart-outline", color: "#FDA4AF" },
] as const;

export default function Index() {
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [sliderWidth, setSliderWidth] = useState<number>(initialSliderWidth);
  const { setServer, server } = useServer();
  const [data, setData] = useState<Awaited<
    ReturnType<typeof fetchHomeData>
  > | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [recentSearches, setRecentSearches] = useState<SearchEntry[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [usernameDraft, setUsernameDraft] = useState<string>("");
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [fan, setFan] = useState<FanType | null>(null);
  const [fanLoading, setFanLoading] = useState<boolean>(false);
  const [fanError, setFanError] = useState<string | null>(null);
  const daysLeft = daysUntilRefresh();
  const refreshText =
  daysLeft === 1 ? "Refreshes tomorrow" : `Refreshes in ${daysLeft} days`;
  const PLAYER_SERVERS: PlayerServer[] = [
    { id: "s1", label: "Server 1", detail: "Fast · HD" },
    { id: "s2", label: "Server 2", detail: "Backup · HD" },
    {
      id: "s3",
      label: "Server 3",
      detail: "Alternate · Auto-next not supported",
    },
  ];

  useEffect(() => {
    const sync = () => {
      getSearches().then(setRecentSearches);
      getUser().then(setUser);
    };
    sync();
    return subscribeSearches(sync);
  }, []);

  useEffect(() => {
    if (!isProfileModalOpen) return;
    peekFanType().then((r) => {
      if (r) setFan(r);
    });
  }, [isProfileModalOpen]);

  const handleRevealFan = async (): Promise<void> => {
    if (fanLoading) return;
    setFanLoading(true);
    setFanError(null);

    const list = await getWatchlist();
    const r = await getFanType(list);

    if (r.status === "ready") {
      setFan(r.result);
    } else {
      if (r.previous) setFan(r.previous);
      setFanError(
        r.status === "not-enough"
          ? "Watch at least 3 anime to unlock your Anime DNA."
          : "Couldn't generate it right now. Try again in a bit.",
      );
    }
    setFanLoading(false);
  };

  useEffect(() => {
    const getData = async () => {
      const data = await fetchHomeData();
      if (data) {
        setData(data);
      } else {
        ToastAndroid.showWithGravity(
          "Something went wrong",
          ToastAndroid.SHORT,
          ToastAndroid.TOP,
        );
      }
    };
    getData();
  }, []);

  const handleShareFan = async (): Promise<void> => {
    if (!fan) return;

    const message = [
      `${fan.emoji} My anime fan type is "${fan.type}"`,
      "",
      fan.summary,
      "",
      fan.topGenres.length ? `Story mix: ${fan.topGenres.join(", ")}` : "",
      fan.recommendation ? `Next on my list: ${fan.recommendation}` : "",
      "",
      "Find yours on anishie:",
      "https://anishie.vercel.app",
    ]
      .filter((line, i, arr) => line !== "" || arr[i - 1] !== "")
      .join("\n");

    try {
      await Share.share({ message });
    } catch (error) {
      console.log("share failed:", error);
    }
  };

  const openProfileModal = (): void => {
    setUsernameDraft(user?.username ?? "");
    setProfileMessage(null);
    setIsProfileModalOpen(true);
  };

  const handlePreferredServerChange = (s: string): void => {
    setServer(s as ServerId);
  };

  const handleSaveUsername = (): void => {
    const nextUsername = usernameDraft.trim();
    if (!nextUsername) {
      setProfileMessage("Enter a username before saving.");
      return;
    }
    updateUsername(usernameDraft);
    setProfileMessage("Username saved. It will apply after the app restarts.");
  };

  const handleClearWatchlist = (): void => {
    Alert.alert(
      "Clear your watchlist?",
      "This removes all anime saved to My List. This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear watchlist",
          style: "destructive",
          onPress: () => {
            clearWatchlist();
            setProfileMessage(
              "Connect this confirmation to your clear-watchlist action.",
            );
          },
        },
      ],
    );
  };

  const handleHeroLayout = (event: LayoutChangeEvent): void => {
    const width = event.nativeEvent.layout.width;
    if (width > 0 && width !== sliderWidth) {
      setSliderWidth(width);
    }
  };

  const handleHeroScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ): void => {
    if (sliderWidth <= 0) return;
    const nextSlide = Math.round(
      event.nativeEvent.contentOffset.x / sliderWidth,
    );
    if (nextSlide !== activeSlide) {
      setActiveSlide(nextSlide);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.screen}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <StatusBar hidden={true} />
          <NavigationBar hidden={true} />

          <View style={styles.topBar}>
            <View style={styles.brandLockup}>
              <View style={styles.brandIcon}>
                <Text style={styles.brandIconText}>A</Text>
              </View>
              <Text style={styles.brandName}>anishie</Text>
              <View style={styles.premiumPill}>
                <Text style={styles.premiumText}>PLUS</Text>
              </View>
            </View>
            <View style={styles.topActions}>
              <Pressable
                onPress={() => {
                  setSearchQuery("");
                  setIsSearchOpen(true);
                }}
                style={styles.iconButton}
                accessibilityRole="button"
                accessibilityLabel="Open search"
              >
                <Text style={styles.searchGlyph}>⌕</Text>
              </Pressable>
              <Pressable
                onPress={openProfileModal}
                style={styles.avatar}
                accessibilityRole="button"
                accessibilityLabel="Open profile settings"
                accessibilityHint="Edit your username or clear your watchlist"
              >
                <Text style={styles.avatarText}>
                  {user?.username.slice(0, 2)}
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.welcomeRow}>
            <View>
              <Text style={styles.eyebrow}>YOUR ANIME, ALL IN ONE PLACE</Text>
              <Text style={styles.welcomeTitle}>Welcome back.</Text>
              <Text style={styles.userName}>{user?.username}</Text>
            </View>
            <View style={styles.streakPill}>
              <Ionicons style={styles.streakIcon} name="flame" />
              <Text style={styles.streakText}>{user?.streak} day streak</Text>
            </View>
          </View>

          <View style={styles.heroCard}>
            {data ? (
              <>
                <ScrollView
                  horizontal
                  pagingEnabled
                  bounces={false}
                  showsHorizontalScrollIndicator={false}
                  onLayout={handleHeroLayout}
                  onMomentumScrollEnd={handleHeroScroll}
                  accessibilityLabel="Featured anime slider. Swipe to view more anime."
                >
                  {data.featured.map((item) => (
                    <FeaturedSlide
                      key={item.title}
                      item={item}
                      width={sliderWidth}
                    />
                  ))}
                </ScrollView>
                <View
                  style={styles.heroPagination}
                  accessibilityLabel={`Featured anime ${activeSlide + 1} of ${data.featured.length}`}
                >
                  {data.featured.map((item, index) => (
                    <View key={item.title} style={styles.paginationTapTarget}>
                      <View
                        style={[
                          styles.pageDot,
                          activeSlide === index && styles.pageDotActive,
                        ]}
                      />
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <FeaturedSkeleton width={sliderWidth} />
            )}
          </View>

          <View style={styles.sectionBlock}>
            <SectionHeading title="Trending this week" action="na" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {data
                ? data.trending.map((item) => (
                    <TrendingCard key={item.title} item={item} />
                  ))
                : Array.from({ length: 4 }, (_, index) => (
                    <TrendingSkeletonCard key={`trending-skeleton-${index}`} />
                  ))}
            </ScrollView>
          </View>

          <View style={styles.sectionBlock}>
            <SectionHeading title="Recent episodes" action="na" />
            <View style={styles.recentList}>
              {data
                ? data.recent.map((item) => (
                    <RecentCard key={item.title} item={item} />
                  ))
                : Array.from({ length: 3 }, (_, index) => (
                    <RecentSkeletonCard key={`recent-skeleton-${index}`} />
                  ))}
            </View>
          </View>
        </ScrollView>
        <Modal
          visible={isSearchOpen}
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={() => setIsSearchOpen(false)}
        >
          <SafeAreaView style={styles.searchScreen}>
            <View style={styles.searchHeader}>
              <Pressable
                onPress={() => setIsSearchOpen(false)}
                style={styles.searchBackButton}
                accessibilityRole="button"
                accessibilityLabel="Close search"
              >
                <Text style={styles.searchBackGlyph}>‹</Text>
              </Pressable>
              <Text style={styles.searchScreenTitle}>Search anime</Text>
              <View style={styles.searchHeaderSpacer} />
            </View>

            <View style={styles.searchInputShell}>
              <Text style={styles.searchInputGlyph}>⌕</Text>
              <TextInput
                autoFocus
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search Animes..."
                placeholderTextColor="#77798C"
                style={styles.searchScreenInput}
                onSubmitEditing={() => {
                  router.navigate({
                    pathname: "/Discover",
                    params: {
                      searchQuery: searchQuery.trim(),
                      t: String(Date.now()),
                    },
                  });
                  addSearch(searchQuery);
                  setIsSearchOpen(false);
                }}
                returnKeyType="search"
                accessibilityLabel="Search anime titles"
              />
              {searchQuery.length > 0 && (
                <Pressable
                  onPress={() => setSearchQuery("")}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search text"
                >
                  <Text style={styles.searchClearGlyph}>×</Text>
                </Pressable>
              )}
            </View>

            <ScrollView
              style={styles.searchResultsScroll}
              contentContainerStyle={styles.searchResultsContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.searchSectionHeading}>
                <View>
                  <Text style={styles.searchEyebrow}>
                    {searchQuery.trim() ? "YOUR SEARCH" : "QUICK DISCOVERY"}
                  </Text>
                  <Text style={styles.searchSectionTitle}>
                    {searchQuery.trim() ? "Ready to search" : "Recent searches"}
                  </Text>
                </View>
                <View style={styles.searchSparkleBadge}>
                  <Text style={styles.searchSparkle}>✦</Text>
                </View>
              </View>

              {searchQuery.trim() ? (
                <View style={styles.searchQueryPreview}>
                  <View style={styles.searchQueryIcon}>
                    <Text style={styles.searchInputGlyph}>⌕</Text>
                  </View>
                  <View style={styles.searchQueryCopy}>
                    <Text style={styles.searchQueryLabel}>Search for</Text>
                    <Text style={styles.searchQueryValue} numberOfLines={1}>
                      “{searchQuery.trim()}”
                    </Text>
                  </View>
                  <Text style={styles.searchQueryArrow}>›</Text>
                </View>
              ) : (
                <View style={styles.searchSuggestionWrap}>
                  {recentSearches.map((suggestion, index) => (
                    <Pressable
                      key={suggestion.query}
                      onPress={() => setSearchQuery(suggestion.query)}
                      style={styles.searchSuggestionChip}
                      accessibilityRole="button"
                      accessibilityLabel={`Search ${suggestion}`}
                    >
                      <Text style={styles.searchSuggestionNumber}>
                        {String(index + 1).padStart(2, "0")}
                      </Text>
                      <Text style={styles.searchSuggestionText}>
                        {suggestion.query}
                      </Text>
                      <Text style={styles.searchSuggestionArrow}>↗</Text>
                    </Pressable>
                  ))}
                </View>
              )}

              <View style={styles.searchBrowseCard}>
                <View style={styles.searchBrowseGlow} />
                <View style={styles.searchBrowseIcon}>
                  <Text style={styles.searchBrowseIconText}>✧</Text>
                </View>
                <View style={styles.searchBrowseCopy}>
                  <Text style={styles.searchBrowseTitle}>
                    Not sure what to watch?
                  </Text>
                  <Text style={styles.searchBrowseCaption}>
                    Explore anime by mood, genre, or world.
                  </Text>
                </View>
                <Text style={styles.searchBrowseArrow}>›</Text>
              </View>

              <View style={styles.searchTipRow}>
                <View style={styles.searchTipLine} />
                <Text style={styles.searchTipText}>
                  YOUR NEXT STORY IS OUT THERE
                </Text>
                <View style={styles.searchTipLine} />
              </View>
            </ScrollView>
          </SafeAreaView>
        </Modal>

        <Modal
          visible={isProfileModalOpen}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setIsProfileModalOpen(false)}
        >
          <SafeAreaView style={styles.profileModalSafeArea}>
            <KeyboardAvoidingView
              style={styles.profileModalOverlay}
              behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={() => setIsProfileModalOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close profile settings"
              />

              <View style={styles.profileSheet}>
                <View style={styles.profileSheetTopRow}>
                  <View style={styles.profileTitleGroup}>
                    <Text style={styles.profileEyebrow}>YOUR ANISHIE</Text>
                    <Text style={styles.profileTitle}>Profile settings</Text>
                  </View>
                  <Pressable
                    onPress={() => setIsProfileModalOpen(false)}
                    style={styles.profileCloseButton}
                    accessibilityRole="button"
                    accessibilityLabel="Close profile settings"
                  >
                    <Ionicons name="close" size={19} color={COLORS.white} />
                  </Pressable>
                </View>

                <ScrollView
                  style={styles.profileContentScroll}
                  contentContainerStyle={styles.profileContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={styles.profileIdentityRow}>
                    <View style={styles.profileAvatarLarge}>
                      <Text style={styles.profileAvatarLargeText}>
                        {(user?.username?.slice(0, 2) || "AN").toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.profileIdentityCopy}>
                      <Text
                        style={styles.profileIdentityName}
                        numberOfLines={1}
                      >
                        {user?.username || "Anime fan"}
                      </Text>
                      <Text style={styles.profileIdentityCaption}>
                        Local profile · no sign-up required
                      </Text>
                    </View>
                    <View style={styles.profileSparkleBadge}>
                      <Ionicons
                        name="sparkles-outline"
                        size={16}
                        color={COLORS.purple}
                      />
                    </View>
                  </View>

                  <View style={styles.animeDnaCard}>
                    <View style={styles.animeDnaGlowTop} />
                    <View style={styles.animeDnaGlowSide} />

                    <View style={styles.animeDnaHeader}>
                      <View style={styles.animeDnaEyebrowWrap}>
                        <View style={styles.animeDnaLiveDot} />
                        <Text style={styles.animeDnaEyebrow}>
                          YOUR ANIME DNA
                        </Text>
                      </View>
                      <View style={styles.animeDnaBadge}>
                        <Ionicons name="sparkles" size={10} color="#DDD3FF" />
                        <Text style={styles.animeDnaBadgeText}>
                          UNIQUE TO YOU
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.animeDnaTitle}>
                      Your taste has a signature.
                    </Text>
                    <Text style={styles.animeDnaIntro}>
                      Your watchlist holds clues. Let’s see what kind of anime
                      fan you are.
                    </Text>

                    {fan ? (
                      <>
                        <View style={styles.animeDnaResultCard}>
                          <View style={styles.animeDnaOrbitOuter} />
                          <View style={styles.animeDnaOrbitInner} />
                          <View style={styles.animeDnaResultTop}>
                            <View style={styles.animeDnaEmojiMedallion}>
                              <Text style={styles.animeDnaEmoji}>
                                {fan.emoji}
                              </Text>
                              <View style={styles.animeDnaMedallionSparkle}>
                                <Ionicons
                                  name="sparkles"
                                  size={9}
                                  color="#171225"
                                />
                              </View>
                            </View>
                            <View style={styles.animeDnaResultNameBlock}>
                              <Text style={styles.animeDnaResultOverline}>
                                YOUR SIGNATURE VIBE
                              </Text>
                              <Text
                                style={styles.animeDnaArchetype}
                                numberOfLines={2}
                              >
                                {fan.type.toUpperCase()}
                              </Text>
                            </View>
                            <View style={styles.animeDnaSeal}>
                              <Text style={styles.animeDnaSealText}>ANI</Text>
                            </View>
                          </View>

                          <Text style={styles.animeDnaDescription}>
                            {fan.summary}
                          </Text>

                          <View style={styles.animeDnaDivider} />

                          <View style={styles.animeDnaTraitsHeading}>
                            <Text style={styles.animeDnaSectionLabel}>
                              YOUR FAN ENERGY
                            </Text>
                            <Text style={styles.animeDnaPersonalMark}>
                              01 / 03
                            </Text>
                          </View>
                          <View style={styles.animeDnaTraitsRow}>
                            {fan.traits.slice(0, 3).map((trait, i) => (
                              <View key={trait} style={styles.animeDnaTrait}>
                                <Ionicons
                                  name={TRAIT_ICONS[i % 3].name}
                                  size={13}
                                  color={TRAIT_ICONS[i % 3].color}
                                />
                                <Text style={styles.animeDnaTraitText}>
                                  {trait}
                                </Text>
                              </View>
                            ))}
                          </View>
                        </View>

                        {fan.topGenres.length > 0 ? (
                          <View style={styles.animeDnaGenresBlock}>
                            <View style={styles.animeDnaGenresHeading}>
                              <Text style={styles.animeDnaSectionLabel}>
                                YOUR STORY MIX
                              </Text>
                              <Ionicons
                                name="stats-chart-outline"
                                size={13}
                                color="#9C8BD5"
                              />
                            </View>
                            <View style={styles.animeDnaGenreChips}>
                              {fan.topGenres.map((genre, i) => (
                                <View
                                  key={genre}
                                  style={[
                                    styles.animeDnaGenreChip,
                                    i === 0 && styles.animeDnaGenreChipPrimary,
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.animeDnaGenreText,
                                      i === 0 &&
                                        styles.animeDnaGenreTextPrimary,
                                    ]}
                                  >
                                    {genre.toUpperCase()}
                                  </Text>
                                  {i === 0 ? (
                                    <Ionicons
                                      name="sparkles"
                                      size={9}
                                      color="#E5DCFF"
                                    />
                                  ) : null}
                                </View>
                              ))}
                            </View>
                          </View>
                        ) : null}

                        {!!fan.recommendation ? (
                          <View style={styles.animeDnaRecommendation}>
                            <View style={styles.animeDnaRecommendationIcon}>
                              <Ionicons
                                name="compass-outline"
                                size={15}
                                color="#C4B5FD"
                              />
                            </View>
                            <Pressable
                              onPress={() => {
                                (router.navigate({
                                  pathname: "/Discover",
                                  params: {
                                    searchQuery: fan.recommendation.trim(),
                                    t: String(Date.now()),
                                  },
                                }),
                                  setIsProfileModalOpen(false));
                              }}
                              style={styles.animeDnaRecommendationCopy}
                            >
                              <Text style={styles.animeDnaRecommendationLabel}>
                                YOUR NEXT QUEST
                              </Text>
                              <Text
                                style={styles.animeDnaRecommendationTitle}
                                numberOfLines={2}
                              >
                                {fan.recommendation}
                              </Text>
                            </Pressable>
                            <Ionicons
                              name="arrow-forward"
                              size={14}
                              color="#C4B5FD"
                            />
                          </View>
                        ) : null}

                        <Pressable
                          onPress={handleShareFan}
                          style={({ pressed }) => [
                            styles.animeDnaShareButton,
                            pressed && styles.profileButtonPressed,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel="Share my anime DNA"
                        >
                          <Ionicons
                            name="share-social-outline"
                            size={15}
                            color="#E5DCFF"
                          />
                          <Text style={styles.animeDnaShareText}>
                            Share my Anime DNA
                          </Text>
                          <Ionicons
                            name="arrow-forward"
                            size={14}
                            color="#E5DCFF"
                          />
                        </Pressable>
                      </>
                    ) : (
                      <View style={styles.animeDnaLockedCard}>
                        <View style={styles.animeDnaLockedEmblem}>
                          <View style={styles.animeDnaLockedRing} />
                          <Ionicons
                            name="finger-print-outline"
                            size={27}
                            color="#D8CCFF"
                          />
                          <View style={styles.animeDnaLockedSparkle}>
                            <Ionicons
                              name="sparkles"
                              size={11}
                              color={COLORS.cyan}
                            />
                          </View>
                        </View>
                        <View style={styles.animeDnaLockedCopy}>
                          <Text style={styles.animeDnaLockedLabel}>
                            PROFILE SEALED
                          </Text>
                          <Text style={styles.animeDnaLockedTitle}>
                            There’s a fan type in there.
                          </Text>
                          <Text style={styles.animeDnaLockedDescription}>
                            Reveal your signature anime vibe, top story genres,
                            and a pick for your next watch.
                          </Text>
                        </View>
                        <View style={styles.animeDnaLockedPreview}>
                          <View style={styles.animeDnaLockedPreviewLine} />
                          <View
                            style={[
                              styles.animeDnaLockedPreviewLine,
                              styles.animeDnaLockedPreviewShort,
                            ]}
                          />
                          <View
                            style={[
                              styles.animeDnaLockedPreviewLine,
                              styles.animeDnaLockedPreviewTiny,
                            ]}
                          />
                        </View>
                      </View>
                    )}

                    {fanError ? (
                      <Text
                        style={[styles.profileMessage, styles.animeDnaError]}
                      >
                        {fanError}
                      </Text>
                    ) : null}

                    <Pressable
                      onPress={handleRevealFan}
                      disabled={fanLoading || !!fan}
                      style={({ pressed }) => [
                        styles.animeDnaButton,
                        (fanLoading || !!fan) && styles.animeDnaButtonDisabled,
                        pressed && styles.profileButtonPressed,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel="Reveal my anime DNA"
                    >
                      {fanLoading ? (
                        <ActivityIndicator size="small" color="#171225" />
                      ) : (
                        <Ionicons
                          name={fan ? "checkmark-circle" : "sparkles"}
                          size={15}
                          color="#171225"
                        />
                      )}
                      <Text style={styles.animeDnaButtonText}>
                        {fanLoading
                          ? "Reading your watchlist..."
                          : fan
                            ? `${refreshText}`
                            : "Reveal my Anime DNA"}
                      </Text>
                      {!fanLoading && !fan ? (
                        <Ionicons
                          name="arrow-forward"
                          size={15}
                          color="#171225"
                        />
                      ) : null}
                    </Pressable>
                    <Text style={styles.animeDnaFootnote}>
                      Based on your watchlist. Titles are sent to generate it,
                      then saved on your phone.
                    </Text>
                  </View>

                  <View style={styles.profilePreferenceCard}>
                    <View style={styles.profileSectionHeader}>
                      <View style={styles.profileSectionIcon}>
                        <Ionicons
                          name="play-circle-outline"
                          size={17}
                          color={COLORS.purple}
                        />
                      </View>
                      <View style={styles.profileSectionHeaderCopy}>
                        <Text style={styles.profileSectionTitle}>
                          Preferred server
                        </Text>
                        <Text style={styles.profileSectionSubtitle}>
                          Your default source for episode playback.
                        </Text>
                      </View>
                      <View style={styles.serverActiveBadge}>
                        <View style={styles.serverActiveDot} />
                        <Text style={styles.serverActiveText}>DEFAULT</Text>
                      </View>
                    </View>

                    <View style={styles.serverOptionsRow}>
                      {PLAYER_SERVERS.map((serverLocal) => {
                        const selected = server === serverLocal.id;
                        return (
                          <Pressable
                            key={serverLocal.id}
                            onPress={() =>
                              handlePreferredServerChange(serverLocal.id)
                            }
                            style={({ pressed }) => [
                              styles.serverOption,
                              selected && styles.serverOptionSelected,
                              pressed && styles.profileButtonPressed,
                            ]}
                            accessibilityRole="radio"
                            accessibilityState={{ selected }}
                            accessibilityLabel={`${serverLocal.label}${selected ? ", selected" : ""}`}
                          >
                            <View
                              style={[
                                styles.serverOptionDot,
                                selected && styles.serverOptionDotSelected,
                              ]}
                            />
                            <Text
                              style={[
                                styles.serverOptionText,
                                selected && styles.serverOptionTextSelected,
                              ]}
                            >
                              {serverLocal.label}
                            </Text>
                            {selected ? (
                              <Ionicons
                                name="checkmark-circle"
                                size={14}
                                color={COLORS.purple}
                              />
                            ) : null}
                          </Pressable>
                        );
                      })}
                    </View>
                    <Text style={styles.serverOptionHint}>
                      Switch any time. Your choice will be the starting server
                      for playback.
                    </Text>
                  </View>

                  <View style={styles.profileDivider} />

                  <View style={styles.watchlistSettingRow}>
                    <View style={styles.clearListIcon}>
                      <Ionicons
                        name="bookmark-outline"
                        size={17}
                        color="#FDA4AF"
                      />
                    </View>
                    <View style={styles.clearListCopy}>
                      <Text style={styles.clearListTitle}>Watchlist</Text>
                      <Text style={styles.clearListDescription}>
                        Remove every anime saved to My List.
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    onPress={handleClearWatchlist}
                    style={({ pressed }) => [
                      styles.clearWatchlistButton,
                      pressed && styles.profileButtonPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Clear watchlist"
                  >
                    <Ionicons name="trash-outline" size={16} color="#FDA4AF" />
                    <Text style={styles.clearWatchlistButtonText}>
                      Clear watchlist
                    </Text>
                  </Pressable>
                </ScrollView>
              </View>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  screen: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { paddingBottom: 28 },
  topBar: {
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandLockup: { flexDirection: "row", alignItems: "center" },
  brandIcon: {
    width: 31,
    height: 31,
    borderRadius: 11,
    backgroundColor: COLORS.violet,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  brandIconText: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "900",
    fontStyle: "italic",
  },
  brandName: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  premiumPill: {
    marginLeft: 8,
    borderRadius: 5,
    backgroundColor: "rgba(167,139,250,0.15)",
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  premiumText: {
    color: COLORS.purple,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
  },
  topActions: { flexDirection: "row", alignItems: "center" },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  searchGlyph: {
    color: COLORS.white,
    fontSize: 29,
    lineHeight: 31,
    transform: [{ rotate: "-20deg" }],
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "#2C3046",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#D7CEFF", fontSize: 15, fontWeight: "800" },
  welcomeRow: {
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 20,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  eyebrow: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.4,
    marginBottom: 8,
  },
  welcomeTitle: {
    color: COLORS.white,
    fontSize: 27,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  userName: {
    color: COLORS.purple,
    fontSize: 27,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  streakPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderColor: COLORS.line,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 1,
  },
  streakIcon: { color: "#FFD18A", fontSize: 12, marginRight: 5 },
  streakText: { color: "#D9D8E3", fontSize: 10, fontWeight: "600" },
  heroCard: {
    height: 350,
    marginHorizontal: 18,
    borderRadius: 25,
    overflow: "hidden",
    backgroundColor: "#17182A",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  heroSlide: { height: "100%", overflow: "hidden", backgroundColor: "#17182A" },
  imageFrame: { flex: 1, overflow: "hidden", backgroundColor: "#191B2B" },
  imagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#191B2B",
  },
  placeholderIcon: {
    width: 36,
    height: 36,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 7,
  },
  placeholderIconText: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 22,
    fontWeight: "300",
    lineHeight: 25,
  },
  placeholderLabel: {
    color: "rgba(255,255,255,0.52)",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1.3,
  },
  heroScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(8,8,16,0.38)",
  },
  heroTopRow: {
    position: "absolute",
    top: 16,
    left: 17,
    right: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  featuredPill: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 20,
    backgroundColor: "rgba(9,10,18,0.62)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.13)",
    flexDirection: "row",
    alignItems: "center",
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.cyan,
    marginRight: 6,
  },
  featuredText: {
    color: "#F4F1FF",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
  },
  bookmarkButton: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: "rgba(9,10,18,0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    shadowColor: "#000000",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  bookmarkButtonSaved: {
    backgroundColor: "rgba(124,92,252,0.88)",
    borderColor: "rgba(221,214,254,0.55)",
    shadowColor: COLORS.violet,
    shadowOpacity: 0.32,
    shadowRadius: 10,
    elevation: 5,
  },
  bookmarkButtonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.96 }],
  },
  bookmarkLabel: {
    color: "#F1EDFC",
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.75,
    marginLeft: 6,
  },
  bookmarkLabelSaved: {
    color: "#FFFFFF",
    marginRight: 4,
  },
  heroCopy: { position: "absolute", left: 19, bottom: 38, right: 12 },
  heroKicker: {
    color: "#D5CBF7",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginBottom: 6,
  },
  heroTitle: {
    color: COLORS.white,
    fontSize: 31,
    fontWeight: "900",
    letterSpacing: -0.9,
    textShadowColor: "rgba(0,0,0,0.45)",
    textShadowRadius: 8,
  },
  heroMetaRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  heroMeta: { color: "#D0CDDC", fontSize: 10, fontWeight: "600" },
  metaDot: { color: "#AAA6BB", fontSize: 12, marginHorizontal: 7 },
  heroButtonRow: { flexDirection: "row", alignItems: "center", marginTop: 13 },
  watchButton: {
    backgroundColor: "#F5F1FF",
    height: 39,
    borderRadius: 13,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  watchPlay: { color: "#171223", fontSize: 11, marginRight: 8 },
  watchButtonText: { color: "#171223", fontWeight: "800", fontSize: 11 },
  heroEpisodes: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
    marginLeft: 11,
  },
  heroPagination: {
    position: "absolute",
    bottom: 11,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: "rgba(8,8,16,0.25)",
  },
  paginationTapTarget: {
    minWidth: 20,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  pageDot: {
    width: 6,
    height: 6,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.55)",
  },
  pageDotActive: { width: 18, backgroundColor: "#D4C7FF" },
  sectionBlock: { marginTop: 26 },
  sectionHeading: {
    paddingHorizontal: 21,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 13,
  },
  sectionTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  sectionAction: { color: COLORS.purple, fontSize: 10, fontWeight: "700" },
  horizontalList: { paddingLeft: 19, paddingRight: 10 },
  trendCard: { width: 126, marginRight: 11 },
  trendPoster: {
    height: 155,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    marginBottom: 9,
  },
  posterTag: {
    position: "absolute",
    left: 7,
    top: 7,
    backgroundColor: "rgba(10,10,18,0.68)",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  posterTagText: {
    color: "#F4F1FF",
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  ratingBadge: {
    position: "absolute",
    right: 7,
    bottom: 7,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "rgba(9,10,18,0.76)",
  },
  ratingStar: { color: "#FFD27B", fontSize: 9, marginRight: 4 },
  ratingText: { color: "#FFFFFF", fontSize: 9, fontWeight: "800" },
  cardTitle: { color: COLORS.white, fontSize: 12, fontWeight: "700" },
  cardSubtitle: { color: COLORS.muted, fontSize: 9, marginTop: 4 },
  recentList: { paddingHorizontal: 19 },
  recentCard: {
    height: 91,
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
    marginBottom: 9,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.055)",
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  recentImage: { width: 70, height: 73, borderRadius: 11, flex: 0 },
  recentInfo: { flex: 1, marginLeft: 12 },
  recentRelease: {
    color: COLORS.cyan,
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 5,
  },
  recentProgressTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.12)",
    marginTop: 8,
    overflow: "hidden",
  },
  recentProgressFill: {
    width: "35%",
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.purple,
  },
  recentArrow: {
    color: COLORS.muted,
    fontSize: 23,
    fontWeight: "300",
    marginHorizontal: 5,
  },

  // Loading placeholders match the existing cards and dark glass palette.
  skeletonBlock: {
    backgroundColor: "#252738",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.035)",
  },
  featuredSkeleton: {
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 13,
    backgroundColor: "#17182A",
  },
  skeletonHeroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  skeletonFeaturedPill: { width: 122, height: 28, borderRadius: 18 },
  skeletonBookmark: { width: 31, height: 31, borderRadius: 12 },
  skeletonHeroCopy: { position: "absolute", left: 19, right: 24, bottom: 40 },
  skeletonKicker: {
    width: "66%",
    height: 9,
    borderRadius: 5,
    marginBottom: 10,
  },
  skeletonHeroTitle: {
    width: "83%",
    height: 31,
    borderRadius: 8,
    marginBottom: 10,
  },
  skeletonMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  skeletonMeta: { width: 42, height: 8, borderRadius: 4, marginRight: 10 },
  skeletonMetaShort: { width: 32, height: 8, borderRadius: 4 },
  skeletonWatchButton: { width: 116, height: 39, borderRadius: 13 },
  skeletonHeroDots: {
    position: "absolute",
    bottom: 14,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
  },
  skeletonActiveDot: {
    width: 18,
    height: 4,
    borderRadius: 3,
    marginHorizontal: 3,
  },
  skeletonDot: { width: 5, height: 4, borderRadius: 3, marginHorizontal: 3 },
  skeletonTrendPoster: { height: 155, borderRadius: 16, marginBottom: 9 },
  skeletonTrendingTitle: {
    width: "78%",
    height: 10,
    borderRadius: 5,
    marginBottom: 6,
  },
  skeletonTrendingSubtitle: { width: "92%", height: 8, borderRadius: 4 },
  skeletonRecentImage: { width: 70, height: 73, borderRadius: 11, flex: 0 },
  skeletonRecentInfo: { flex: 1, marginLeft: 12 },
  skeletonRecentRelease: {
    width: 78,
    height: 7,
    borderRadius: 4,
    marginBottom: 7,
  },
  skeletonRecentTitle: {
    width: "72%",
    height: 10,
    borderRadius: 5,
    marginBottom: 6,
  },
  skeletonRecentSubtitle: { width: "88%", height: 8, borderRadius: 4 },
  skeletonRecentProgress: {
    width: "95%",
    height: 3,
    borderRadius: 2,
    marginTop: 9,
  },
  skeletonRecentArrow: {
    width: 10,
    height: 20,
    borderRadius: 5,
    marginHorizontal: 5,
  },

  profileModalSafeArea: {
    flex: 1,
    backgroundColor: "rgba(5,5,12,0.72)",
  },
  profileModalOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingVertical: 20,
  },
  profileSheet: {
    width: "100%",
    maxWidth: 440,
    maxHeight: "92%",
    padding: 18,
    borderRadius: 24,
    backgroundColor: "#141520",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    shadowColor: "#000000",
    shadowOpacity: 0.35,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 16 },
    elevation: 14,
  },
  profileSheetTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
  },
  profileContentScroll: {
    flexGrow: 0,
  },
  profileContent: {
    paddingBottom: 3,
  },
  profileTitleGroup: { flex: 1 },
  profileEyebrow: {
    color: COLORS.purple,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.5,
    marginBottom: 5,
  },
  profileTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  profileCloseButton: {
    width: 35,
    height: 35,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  profileIdentityRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    padding: 12,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.045)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
  },
  profileAvatarLarge: {
    width: 43,
    height: 43,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: "rgba(124,92,252,0.22)",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.4)",
  },
  profileAvatarLargeText: {
    color: "#E4DCFF",
    fontSize: 12,
    fontWeight: "900",
  },
  profileIdentityCopy: { flex: 1, marginLeft: 11 },
  profileIdentityName: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800",
  },
  profileIdentityCaption: {
    color: COLORS.muted,
    fontSize: 8,
    marginTop: 4,
  },
  profileSparkleBadge: {
    width: 31,
    height: 31,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: "rgba(167,139,250,0.1)",
  },
  profilePreferenceCard: {
    marginBottom: 10,
    padding: 12,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "#10111A",
  },
  profileSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  profileSectionIcon: {
    width: 33,
    height: 33,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.2)",
    backgroundColor: "rgba(167,139,250,0.1)",
  },
  profileSectionHeaderCopy: { flex: 1 },
  profileSectionTitle: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800",
  },
  profileSectionSubtitle: {
    marginTop: 3,
    color: COLORS.muted,
    fontSize: 8,
    lineHeight: 12,
  },
  serverActiveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: "rgba(131,231,244,0.08)",
  },
  serverActiveDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.cyan,
  },
  serverActiveText: {
    color: COLORS.cyan,
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  serverOptionsRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 11,
  },
  serverOption: {
    minHeight: 36,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  serverOptionSelected: {
    borderColor: "rgba(167,139,250,0.48)",
    backgroundColor: "rgba(167,139,250,0.1)",
  },
  serverOptionDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#666779",
  },
  serverOptionDotSelected: { backgroundColor: COLORS.purple },
  serverOptionText: {
    color: "#A1A1AA",
    fontSize: 8,
    fontWeight: "700",
  },
  serverOptionTextSelected: { color: COLORS.white },
  serverOptionHint: {
    marginTop: 8,
    color: COLORS.muted,
    fontSize: 8,
    lineHeight: 12,
  },
  animeDnaCard: {
    position: "relative",
    overflow: "hidden",
    marginBottom: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.3)",
    backgroundColor: "#11111B",
  },
  animeDnaGlowTop: {
    position: "absolute",
    top: -70,
    right: -45,
    width: 190,
    height: 145,
    borderRadius: 95,
    backgroundColor: "rgba(124,92,252,0.16)",
  },
  animeDnaGlowSide: {
    position: "absolute",
    bottom: 130,
    left: -115,
    width: 190,
    height: 130,
    borderRadius: 95,
    backgroundColor: "rgba(131,231,244,0.045)",
  },
  animeDnaHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  animeDnaEyebrowWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  animeDnaLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.cyan,
  },
  animeDnaEyebrow: {
    color: "#D8CCFF",
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.3,
  },
  animeDnaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(216,204,255,0.15)",
    backgroundColor: "rgba(167,139,250,0.1)",
  },
  animeDnaBadgeText: {
    color: "#DDD3FF",
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  animeDnaTitle: {
    marginTop: 11,
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: -0.55,
  },
  animeDnaIntro: {
    marginTop: 4,
    color: COLORS.muted,
    fontSize: 9,
    lineHeight: 14,
  },
  animeDnaResultCard: {
    position: "relative",
    overflow: "hidden",
    marginTop: 13,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.23)",
    backgroundColor: "rgba(124,92,252,0.11)",
  },
  animeDnaOrbitOuter: {
    position: "absolute",
    top: -45,
    right: -36,
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 1,
    borderColor: "rgba(216,204,255,0.1)",
  },
  animeDnaOrbitInner: {
    position: "absolute",
    top: -27,
    right: -18,
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 1,
    borderColor: "rgba(216,204,255,0.1)",
  },
  animeDnaResultTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  animeDnaEmojiMedallion: {
    width: 50,
    height: 50,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "rgba(216,204,255,0.35)",
    backgroundColor: "rgba(167,139,250,0.18)",
  },
  animeDnaEmoji: {
    fontSize: 25,
  },
  animeDnaMedallionSparkle: {
    position: "absolute",
    right: -4,
    top: -4,
    width: 17,
    height: 17,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    backgroundColor: COLORS.cyan,
  },
  animeDnaResultNameBlock: {
    flex: 1,
  },
  animeDnaResultOverline: {
    color: "#AFA5D7",
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 1,
  },
  animeDnaArchetype: {
    marginTop: 4,
    color: "#F0EAFE",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.25,
  },
  animeDnaSeal: {
    width: 29,
    height: 29,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "rgba(216,204,255,0.24)",
    backgroundColor: "rgba(9,10,18,0.24)",
  },
  animeDnaSealText: {
    color: "rgba(233,213,255,0.72)",
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  animeDnaDescription: {
    marginTop: 10,
    color: "#D3D0DF",
    fontSize: 9,
    lineHeight: 15,
  },
  animeDnaDivider: {
    height: StyleSheet.hairlineWidth,
    marginTop: 11,
    marginBottom: 9,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  animeDnaTraitsHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 7,
  },
  animeDnaSectionLabel: {
    color: "#AFA5D7",
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 0.9,
  },
  animeDnaPersonalMark: {
    color: "rgba(216,204,255,0.4)",
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  animeDnaTraitsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  animeDnaTrait: {
    minHeight: 25,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  animeDnaTraitText: {
    color: "#E6E2F1",
    fontSize: 7,
    fontWeight: "800",
  },
  animeDnaGenresBlock: {
    marginTop: 12,
    paddingHorizontal: 2,
  },
  animeDnaGenresHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 7,
  },
  animeDnaGenreChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
  },
  animeDnaGenreChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "rgba(255,255,255,0.035)",
  },
  animeDnaGenreChipPrimary: {
    borderColor: "rgba(167,139,250,0.3)",
    backgroundColor: "rgba(167,139,250,0.13)",
  },
  animeDnaGenreText: {
    color: "#B9B6C7",
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 0.45,
  },
  animeDnaGenreTextPrimary: {
    color: "#E0D7FF",
  },
  animeDnaRecommendation: {
    minHeight: 51,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 11,
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(131,231,244,0.12)",
    backgroundColor: "rgba(131,231,244,0.045)",
  },
  animeDnaRecommendationIcon: {
    width: 31,
    height: 31,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: "rgba(167,139,250,0.12)",
  },
  animeDnaRecommendationCopy: {
    flex: 1,
  },
  animeDnaRecommendationLabel: {
    color: COLORS.cyan,
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 0.85,
  },
  animeDnaRecommendationTitle: {
    marginTop: 3,
    color: COLORS.white,
    fontSize: 9,
    fontWeight: "800",
  },
  animeDnaShareButton: {
    minHeight: 39,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.25)",
    backgroundColor: "rgba(167,139,250,0.1)",
  },
  animeDnaShareText: {
    color: "#E5DCFF",
    fontSize: 8,
    fontWeight: "900",
  },
  animeDnaLockedCard: {
    position: "relative",
    overflow: "hidden",
    minHeight: 133,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginTop: 13,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.21)",
    backgroundColor: "rgba(124,92,252,0.09)",
  },
  animeDnaLockedEmblem: {
    width: 52,
    height: 52,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "rgba(216,204,255,0.28)",
    backgroundColor: "rgba(167,139,250,0.15)",
  },
  animeDnaLockedRing: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(216,204,255,0.18)",
  },
  animeDnaLockedSparkle: {
    position: "absolute",
    right: -4,
    top: -4,
  },
  animeDnaLockedCopy: {
    flex: 1,
  },
  animeDnaLockedLabel: {
    color: "#BEB0F2",
    fontSize: 6,
    fontWeight: "900",
    letterSpacing: 1,
  },
  animeDnaLockedTitle: {
    marginTop: 4,
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "900",
  },
  animeDnaLockedDescription: {
    marginTop: 4,
    color: COLORS.muted,
    fontSize: 8,
    lineHeight: 13,
  },
  animeDnaLockedPreview: {
    position: "absolute",
    right: 9,
    bottom: 8,
    flexDirection: "row",
    gap: 3,
    opacity: 0.45,
  },
  animeDnaLockedPreviewLine: {
    width: 19,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#C4B5FD",
  },
  animeDnaLockedPreviewShort: {
    width: 12,
    backgroundColor: COLORS.cyan,
  },
  animeDnaLockedPreviewTiny: {
    width: 7,
    backgroundColor: "#FDA4AF",
  },
  animeDnaError: {
    marginTop: 9,
  },
  animeDnaButton: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "#C4B5FD",
  },
  animeDnaButtonDisabled: {
    opacity: 0.58,
  },
  animeDnaButtonText: {
    flex: 1,
    textAlign: "center",
    color: "#171225",
    fontSize: 9,
    fontWeight: "900",
  },
  animeDnaFootnote: {
    marginTop: 7,
    color: COLORS.muted,
    fontSize: 7,
    lineHeight: 11,
    textAlign: "center",
  },
  personalityFootnote: {
    marginTop: 7,
    textAlign: "center",
    color: COLORS.muted,
    fontSize: 7,
  },
  profileUsernameSection: {
    marginTop: 2,
  },
  profileFieldLabel: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  usernameInputRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  usernameInputShell: {
    height: 45,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    borderRadius: 13,
    backgroundColor: "#0E0F18",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.24)",
  },
  usernameInput: {
    flex: 1,
    height: "100%",
    color: COLORS.white,
    fontSize: 11,
    marginLeft: 9,
    paddingVertical: 0,
  },
  saveUsernameButton: {
    height: 45,
    minWidth: 66,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
    paddingHorizontal: 13,
    borderRadius: 13,
    backgroundColor: COLORS.violet,
  },
  saveUsernameText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
  },
  profileMessage: {
    color: "#C4B5FD",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 8,
  },
  profileDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.line,
    marginTop: 16,
    marginBottom: 14,
  },
  watchlistSettingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  clearListIcon: {
    width: 37,
    height: 37,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "rgba(251,113,133,0.1)",
  },
  clearListCopy: { flex: 1, marginLeft: 10 },
  clearListTitle: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "800",
  },
  clearListDescription: {
    color: COLORS.muted,
    fontSize: 8,
    marginTop: 4,
  },
  clearWatchlistButton: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "rgba(251,113,133,0.075)",
    borderWidth: 1,
    borderColor: "rgba(251,113,133,0.2)",
  },
  clearWatchlistButtonText: {
    color: "#FDA4AF",
    fontSize: 10,
    fontWeight: "800",
    marginLeft: 7,
  },
  profileButtonPressed: { opacity: 0.82, transform: [{ scale: 0.98 }] },

  searchScreen: { flex: 1, backgroundColor: COLORS.background },
  searchHeader: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  searchBackButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.055)",
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  searchBackGlyph: {
    color: COLORS.white,
    fontSize: 30,
    lineHeight: 33,
    fontWeight: "300",
    marginTop: -3,
  },
  searchScreenTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  searchHeaderSpacer: { width: 36, height: 36 },
  searchInputShell: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: "#151622",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.42)",
    shadowColor: COLORS.violet,
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 3,
  },
  searchInputGlyph: {
    color: COLORS.purple,
    fontSize: 27,
    lineHeight: 30,
    transform: [{ rotate: "-20deg" }],
  },
  searchScreenInput: {
    flex: 1,
    color: COLORS.white,
    fontSize: 12,
    paddingVertical: 12,
    marginLeft: 10,
  },
  searchClearGlyph: {
    color: COLORS.muted,
    fontSize: 24,
    lineHeight: 27,
    paddingLeft: 8,
  },
  searchResultsScroll: { flex: 1, marginTop: 28 },
  searchResultsContent: { paddingHorizontal: 20, paddingBottom: 30 },
  searchSectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  searchEyebrow: {
    color: COLORS.purple,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.5,
    marginBottom: 5,
  },
  searchSectionTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  searchSparkleBadge: {
    width: 37,
    height: 37,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(167,139,250,0.1)",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.17)",
  },
  searchSparkle: { color: "#D8CEFF", fontSize: 18 },
  searchSuggestionWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginRight: -7,
  },
  searchSuggestionChip: {
    minHeight: 43,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 11,
    marginRight: 7,
    marginBottom: 8,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.045)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
  },
  searchSuggestionNumber: {
    color: "#74768A",
    fontSize: 7,
    fontWeight: "900",
    marginRight: 7,
  },
  searchSuggestionText: { color: "#E5E3EF", fontSize: 9, fontWeight: "700" },
  searchSuggestionArrow: { color: COLORS.purple, fontSize: 11, marginLeft: 8 },
  searchQueryPreview: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    borderRadius: 15,
    backgroundColor: "rgba(167,139,250,0.075)",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.19)",
  },
  searchQueryIcon: {
    width: 37,
    height: 37,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(167,139,250,0.12)",
  },
  searchQueryCopy: { flex: 1, marginLeft: 11 },
  searchQueryLabel: { color: COLORS.muted, fontSize: 8, fontWeight: "600" },
  searchQueryValue: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 3,
  },
  searchQueryArrow: {
    color: "#D8CEFF",
    fontSize: 24,
    fontWeight: "300",
    marginLeft: 6,
  },
  searchBrowseCard: {
    minHeight: 90,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    paddingHorizontal: 13,
    marginTop: 26,
    borderRadius: 17,
    backgroundColor: "#151522",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.075)",
  },
  searchBrowseGlow: {
    position: "absolute",
    right: -28,
    top: -41,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(124,92,252,0.13)",
  },
  searchBrowseIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(167,139,250,0.14)",
  },
  searchBrowseIconText: { color: "#D7CCFF", fontSize: 23 },
  searchBrowseCopy: { flex: 1, marginLeft: 11 },
  searchBrowseTitle: { color: COLORS.white, fontSize: 10, fontWeight: "800" },
  searchBrowseCaption: { color: COLORS.muted, fontSize: 8, marginTop: 5 },
  searchBrowseArrow: { color: COLORS.purple, fontSize: 22, marginLeft: 6 },
  searchTipRow: { flexDirection: "row", alignItems: "center", marginTop: 31 },
  searchTipLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  searchTipText: {
    color: "#656779",
    fontSize: 6,
    fontWeight: "800",
    letterSpacing: 1.1,
    marginHorizontal: 10,
  },
});

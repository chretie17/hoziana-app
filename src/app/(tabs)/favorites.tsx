import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { FavoriteButton } from "@/components/FavoriteButton";
import { Kicker, Screen } from "@/components/ui";
import { useContent } from "@/lib/content";
import { useFavorites } from "@/lib/favorites";
import { useLanguage } from "@/lib/i18n";
import { usePlayer, type Track } from "@/lib/player";
import { fonts, usePalette } from "@/lib/theme";
import type { Song } from "@/lib/types";

const asTrack = (song: Song): Track => ({ slug: song.slug, title: song.title, url: song.audioUrl as string });

/** The first sung line, to tell songs apart at a glance. */
function firstLine(song: Song): string {
  return song.paragraphs.flatMap((paragraph) => paragraph.split("\n")).map((line) => line.trim()).find(Boolean) ?? "";
}

/**
 * The songs kept with ♡, as cards: each with its opening line and its own
 * play button, which carries on through the rest of the list. Play all and
 * Shuffle at the top; the one playing now is lit.
 */
export default function Favorites() {
  const { content } = useContent();
  const { t } = useLanguage();
  const palette = usePalette();
  const { favorites } = useFavorites();
  const { track, status, playList, toggle } = usePlayer();

  const kept = useMemo(() => {
    const bySlug = new Map(content.songs.map((song) => [song.slug, song]));
    return favorites.map((slug) => bySlug.get(slug)).filter((song): song is Song => Boolean(song));
  }, [content.songs, favorites]);
  const playable = kept.filter((song) => song.audioUrl);

  const playFrom = (song: Song) => {
    if (track?.slug === song.slug) {
      toggle(asTrack(song));
      return;
    }
    playList(playable.map(asTrack), playable.findIndex((entry) => entry.slug === song.slug));
  };
  const shuffle = () => {
    const order = [...playable];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    playList(order.map(asTrack));
  };

  return (
    <Screen>
      <FlatList
        data={kept}
        keyExtractor={(song) => song.slug}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={[styles.hero, { backgroundColor: palette.dark }]}>
            <View style={styles.heroTop}>
              <View style={styles.flex}>
                <Kicker light>{content.brand.name}</Kicker>
                <Text style={[styles.title, { color: palette.onDark }]}>{t.mySongs}</Text>
                <Text style={[styles.count, { color: palette.onDarkMuted }]}>{kept.length ? t.keptCount(kept.length) : t.noFavoritesYet}</Text>
              </View>
              <View style={[styles.medallion, { backgroundColor: palette.accent }]}>
                <Ionicons name="heart" size={34} color={palette.dark} />
              </View>
            </View>
            {playable.length > 0 ? (
              <View style={styles.actions}>
                <Pressable
                  onPress={() => playList(playable.map(asTrack))}
                  style={({ pressed }) => [styles.playAll, { backgroundColor: palette.accent }, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <Ionicons name="play" size={18} color={palette.dark} />
                  <Text style={[styles.playAllText, { color: palette.dark }]}>{t.playAll}</Text>
                </Pressable>
                {playable.length > 1 ? (
                  <Pressable
                    onPress={shuffle}
                    style={({ pressed }) => [styles.shuffle, { borderColor: palette.darkSoft }, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel={t.shuffle}
                  >
                    <Ionicons name="shuffle" size={19} color={palette.onDark} />
                    <Text style={[styles.shuffleText, { color: palette.onDark }]}>{t.shuffle}</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={[styles.emptyRing, { borderColor: palette.line }]}>
              <View style={[styles.emptyHeart, { backgroundColor: palette.sand }]}>
                <Ionicons name="heart-outline" size={40} color={palette.accentDeep} />
              </View>
            </View>
            <Text style={[styles.emptyTitle, { color: palette.ink }]}>{t.favoritesEmptyTitle}</Text>
            <Text style={[styles.emptyBody, { color: palette.muted }]}>{t.favoritesEmptyBody}</Text>
            <Pressable
              onPress={() => router.navigate("/songs")}
              style={({ pressed }) => [styles.emptyButton, { backgroundColor: palette.accentDeep }, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Ionicons name="book" size={17} color="#fff" />
              <Text style={styles.emptyButtonText}>{t.openSongbook}</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item: song }) => {
          const current = track?.slug === song.slug;
          const playing = current && status.playing;
          const line = firstLine(song);
          return (
            <Pressable
              onPress={() => router.push({ pathname: "/song/[slug]", params: { slug: song.slug } })}
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: current ? palette.dark : palette.card, borderColor: current ? palette.dark : palette.line },
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={song.title}
            >
              <View style={[styles.number, { backgroundColor: current ? "rgba(255,255,255,0.1)" : palette.sand }]}>
                {playing ? (
                  <Ionicons name="musical-notes" size={18} color={palette.accent} />
                ) : (
                  <Text style={[styles.numberText, { color: current ? palette.accent : palette.accentDeep }]}>{song.order ?? "—"}</Text>
                )}
              </View>
              <View style={styles.cardText}>
                <Text numberOfLines={1} style={[styles.songTitle, { color: current ? palette.onDark : palette.ink }]}>{song.title}</Text>
                {line ? <Text numberOfLines={1} style={[styles.line, { color: current ? palette.onDarkMuted : palette.muted }]}>“{line}”</Text> : null}
              </View>
              {song.audioUrl ? (
                <Pressable
                  onPress={() => playFrom(song)}
                  hitSlop={6}
                  style={[styles.play, { backgroundColor: current ? palette.accent : palette.accentDeep }]}
                  accessibilityRole="button"
                  accessibilityLabel={playing ? `${t.paused}: ${song.title}` : `${t.listenWhileReading}: ${song.title}`}
                >
                  <Ionicons name={playing ? "pause" : "play"} size={17} color={current ? palette.dark : "#fff"} style={playing ? undefined : styles.playNudge} />
                </Pressable>
              ) : null}
              <FavoriteButton slug={song.slug} title={song.title} size={18} light={current} />
            </Pressable>
          );
        }}
        ListFooterComponent={kept.length > 0 ? <Text style={[styles.footer, { color: palette.muted }]}>{t.favoritesPrivate}</Text> : null}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
  list: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 28, gap: 10 },

  hero: { padding: 20, borderRadius: 28, gap: 18, marginBottom: 6 },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  title: { fontFamily: fonts.display, fontSize: 40, lineHeight: 44, marginTop: 6 },
  count: { fontFamily: fonts.textMedium, fontSize: 13.5, marginTop: 2 },
  medallion: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-8deg" }] },
  actions: { flexDirection: "row", gap: 10 },
  playAll: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, height: 50, borderRadius: 25 },
  playAllText: { fontFamily: fonts.textBold, fontSize: 15 },
  shuffle: { flexDirection: "row", alignItems: "center", gap: 8, height: 50, paddingHorizontal: 18, borderRadius: 25, borderWidth: 1 },
  shuffleText: { fontFamily: fonts.textBold, fontSize: 14 },

  card: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, paddingRight: 8, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth },
  number: { width: 46, height: 46, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  numberText: { fontFamily: fonts.display, fontSize: 20 },
  cardText: { flex: 1, gap: 3 },
  songTitle: { fontFamily: fonts.textBold, fontSize: 15 },
  line: { fontFamily: fonts.displayItalic, fontSize: 14 },
  play: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  playNudge: { marginLeft: 2 },

  empty: { alignItems: "center", paddingHorizontal: 20, paddingTop: 30, gap: 12 },
  emptyRing: { width: 132, height: 132, borderRadius: 66, borderWidth: 1, borderStyle: "dashed", alignItems: "center", justifyContent: "center", marginBottom: 6 },
  emptyHeart: { width: 96, height: 96, borderRadius: 48, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, textAlign: "center" },
  emptyBody: { fontFamily: fonts.text, fontSize: 15, lineHeight: 22, textAlign: "center" },
  emptyButton: { flexDirection: "row", alignItems: "center", gap: 9, height: 50, paddingHorizontal: 22, borderRadius: 25, marginTop: 8 },
  emptyButtonText: { color: "#fff", fontFamily: fonts.textBold, fontSize: 15 },

  footer: { fontFamily: fonts.text, fontSize: 12.5, textAlign: "center", marginTop: 10 },
});

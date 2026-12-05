import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from "react-native";

import { useFavorites } from "@/lib/favorites";
import { useLanguage } from "@/lib/i18n";
import { usePalette } from "@/lib/theme";

const native = Platform.OS !== "web";
/** Little hearts thrown out in a ring when a song is kept. */
const sparks = [0, 1, 2, 3, 4, 5, 6, 7];

/**
 * The heart that keeps a song. Kept, it springs up and throws out a ring of
 * small hearts, with a light tap on the phone; let go, it settles quietly.
 * `light` is for the dark header of a song's page.
 */
export function FavoriteButton({ slug, title, light = false, size = 24 }: { slug: string; title: string; light?: boolean; size?: number }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { t } = useLanguage();
  const palette = usePalette();
  const kept = isFavorite(slug);
  const [scale] = useState(() => new Animated.Value(1));
  const [burst] = useState(() => new Animated.Value(0));

  const press = () => {
    const now = toggleFavorite(slug);
    if (native) void Haptics.impactAsync(now ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    scale.setValue(now ? 0.6 : 1);
    if (now) {
      burst.setValue(0);
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, friction: 3, tension: 140, useNativeDriver: native }),
        Animated.timing(burst, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
      ]).start();
    } else {
      Animated.sequence([
        Animated.timing(scale, { toValue: 0.8, duration: 90, useNativeDriver: native }),
        Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: native }),
      ]).start();
    }
  };

  const colour = kept ? (light ? palette.accent : palette.accentDeep) : light ? palette.onDark : palette.muted;
  const box = size + 20;
  return (
    <Pressable
      onPress={press}
      hitSlop={10}
      style={[styles.button, { width: box, height: box, borderRadius: box / 2 }, light ? styles.onDark : { backgroundColor: palette.sand }]}
      accessibilityRole="button"
      accessibilityState={{ selected: kept }}
      accessibilityLabel={kept ? `${t.removeFavorite}: ${title}` : `${t.addFavorite}: ${title}`}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {sparks.map((spark) => {
          const angle = (spark / sparks.length) * Math.PI * 2;
          const distance = size * 1.25;
          return (
            <Animated.View
              key={spark}
              style={[
                styles.spark,
                {
                  left: box / 2 - 5,
                  top: box / 2 - 5,
                  opacity: burst.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 0.8, 0] }),
                  transform: [
                    { translateX: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * distance] }) },
                    { translateY: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * distance] }) },
                    { scale: burst.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.2, 1, 0.4] }) },
                  ],
                },
              ]}
            >
              <Ionicons name="heart" size={10} color={spark % 2 ? palette.accent : light ? "#ffffff" : palette.accentDeep} />
            </Animated.View>
          );
        })}
      </View>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons name={kept ? "heart" : "heart-outline"} size={size} color={colour} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: "center", justifyContent: "center", overflow: "visible" },
  onDark: { backgroundColor: "rgba(255,255,255,0.1)" },
  spark: { position: "absolute", width: 10, height: 10 },
});

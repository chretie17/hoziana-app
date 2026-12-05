import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import type { BottomTabBarProps } from "expo-router/tabs";
import { useEffect, useState } from "react";
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import type { IconName } from "@/components/ui";
import { useFavorites } from "@/lib/favorites";
import { fonts, usePalette } from "@/lib/theme";

const native = Platform.OS !== "web";

export const tabIcons: Record<string, [IconName, IconName]> = {
  index: ["home", "home-outline"],
  songs: ["book", "book-outline"],
  favorites: ["heart", "heart-outline"],
  listen: ["play-circle", "play-circle-outline"],
  updates: ["newspaper", "newspaper-outline"],
  story: ["people", "people-outline"],
};

/**
 * The app's menu: a rounded bar floating above the page. The tab that is open
 * grows into a bright pill with its name; the others are their icons, so six
 * fit comfortably on a small phone. The heart carries how many songs are kept.
 */
export function TabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const palette = usePalette();
  const { favorites } = useFavorites();

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10), backgroundColor: palette.page }]}>
      <View style={[styles.bar, { backgroundColor: palette.dark }]} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = typeof options.title === "string" ? options.title : route.name;
          const focused = state.index === index;
          const press = () => {
            const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              if (native) void Haptics.selectionAsync().catch(() => undefined);
              navigation.navigate(route.name, route.params);
            }
          };
          return (
            <Tab
              key={route.key}
              label={label}
              icons={tabIcons[route.name] ?? ["ellipse", "ellipse-outline"]}
              focused={focused}
              badge={route.name === "favorites" && favorites.length > 0 ? favorites.length : 0}
              onPress={press}
              onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
            />
          );
        })}
      </View>
    </View>
  );
}

function Tab({ label, icons, focused, badge, onPress, onLongPress }: { label: string; icons: [IconName, IconName]; focused: boolean; badge: number; onPress: () => void; onLongPress: () => void }) {
  const palette = usePalette();
  // 0 resting, 1 open: the pill widens and its name fades in.
  const [open] = useState(() => new Animated.Value(focused ? 1 : 0));
  useEffect(() => {
    Animated.timing(open, { toValue: focused ? 1 : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [focused, open]);

  return (
    <Animated.View style={[styles.slot, { flexGrow: open.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] }) }]}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={badge ? `${label}, ${badge}` : label}
        style={styles.press}
      >
        <Animated.View
          style={[
            styles.pill,
            {
              backgroundColor: open.interpolate({ inputRange: [0, 1], outputRange: ["rgba(255,255,255,0)", palette.accent] }),
              paddingHorizontal: open.interpolate({ inputRange: [0, 1], outputRange: [0, 14] }),
            },
          ]}
        >
          <View>
            <Ionicons name={focused ? icons[0] : icons[1]} size={21} color={focused ? palette.dark : palette.onDarkMuted} />
            {badge > 0 && !focused ? (
              <View style={[styles.badge, { backgroundColor: palette.accent, borderColor: palette.dark }]}>
                <Text style={[styles.badgeText, { color: palette.dark }]}>{badge > 99 ? "99+" : badge}</Text>
              </View>
            ) : null}
          </View>
          {focused ? (
            <Animated.Text numberOfLines={1} style={[styles.label, { color: palette.dark, opacity: open }]}>{label}</Animated.Text>
          ) : null}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 12, paddingTop: 8 },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    height: 64,
    paddingHorizontal: 7,
    borderRadius: 32,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  slot: { flexBasis: 0, minWidth: 44, height: 50 },
  press: { flex: 1, alignItems: "center", justifyContent: "center" },
  pill: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, height: 46, minWidth: 46, borderRadius: 23 },
  label: { flexShrink: 1, fontFamily: fonts.textBold, fontSize: 13 },
  badge: { position: "absolute", top: -6, right: -10, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  badgeText: { fontFamily: fonts.textBold, fontSize: 9.5 },
});

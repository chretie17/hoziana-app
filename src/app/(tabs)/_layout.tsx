import { Tabs } from "expo-router";

import { TabBar } from "@/components/TabBar";
import { useLanguage } from "@/lib/i18n";

export default function TabLayout() {
  const { t } = useLanguage();

  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: t.tabs.home }} />
      <Tabs.Screen name="songs" options={{ title: t.tabs.songs }} />
      <Tabs.Screen name="favorites" options={{ title: t.tabs.favorites }} />
      <Tabs.Screen name="listen" options={{ title: t.tabs.listen }} />
      <Tabs.Screen name="updates" options={{ title: t.tabs.updates }} />
      <Tabs.Screen name="story" options={{ title: t.tabs.story }} />
    </Tabs>
  );
}

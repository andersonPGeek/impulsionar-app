import { Tabs } from 'expo-router';
import { Platform } from 'react-native';

import { TabIcon } from '@/components/TabIcon';
import { colors, fonts } from '@/theme';

const TABS = [
  { name: 'index', title: 'Início', icon: 'home-variant' },
  { name: 'carreira', title: 'Carreira', icon: 'map-marker-path' },
  { name: 'oportunidades', title: 'Vagas', icon: 'briefcase-variant' },
  { name: 'formacao', title: 'Formação', icon: 'school' },
  { name: 'mentor', title: 'Mentor IA', icon: 'robot-happy' },
] as const;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.growth,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.headingSemi, fontSize: 11 },
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopWidth: 0,
          height: Platform.OS === 'ios' ? 88 : 68,
          paddingTop: 8,
          shadowColor: colors.deepOcean,
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 12,
        },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, focused }) => <TabIcon name={t.icon} color={color} focused={focused} />,
          }}
        />
      ))}
    </Tabs>
  );
}

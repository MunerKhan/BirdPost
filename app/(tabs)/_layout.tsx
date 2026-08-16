import React from 'react';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors } from '@/lib/theme';

const Icon = ({ value }: { value: string }) => <Text style={{ fontSize: 20 }}>{value}</Text>;
export default function TabsLayout() {
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.mossDark, tabBarInactiveTintColor: colors.muted, tabBarStyle: { backgroundColor: colors.paper, borderTopColor: colors.line, height: 82, paddingTop: 7 }, tabBarLabelStyle: { fontWeight: '700', paddingBottom: 8 } }}>
    <Tabs.Screen name="nest" options={{ title: 'Nest', tabBarIcon: () => <Icon value="🪺" /> }} />
    <Tabs.Screen name="people" options={{ title: 'People', tabBarIcon: () => <Icon value="👥" /> }} />
    <Tabs.Screen name="birds" options={{ title: 'Birds', tabBarIcon: () => <Icon value="🕊️" /> }} />
    <Tabs.Screen name="profile" options={{ title: 'You', tabBarIcon: () => <Icon value="✉️" /> }} />
  </Tabs>;
}

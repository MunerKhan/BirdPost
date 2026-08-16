import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MessageCard } from '@/components/MessageCard';
import { Button, Card, EmptyState, ScreenTitle } from '@/components/ui';
import { colors } from '@/lib/theme';
import { listMessages } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import type { MessageRow } from '@/types';

export default function NestScreen() {
  const { user, profile } = useAuth(); const [messages, setMessages] = useState<MessageRow[]>([]); const [now, setNow] = useState(Date.now()); const [loading, setLoading] = useState(false);
  const load = useCallback(async () => { if (!user) return; try { setLoading(true); setMessages(await listMessages()); } catch (error: any) { Alert.alert('Could not load your Nest', error.message ?? 'Please try again.'); } finally { setLoading(false); } }, [user?.id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    if (!user) return;

    // Supabase Realtime reuses an existing channel when the topic is the same.
    // React development remounts/Fast Refresh can rerun this effect before the
    // previous async removeChannel() finishes, so give each subscription a
    // unique topic to avoid attaching callbacks to an already-subscribed channel.
    const topic = `user:${user.id}:messages:${Date.now()}:${Math.random().toString(36).slice(2)}`;
    const channel = supabase
      .channel(topic)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => load())
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user?.id, load]);
  if (!user) return null;
  const incoming = messages.filter((m) => m.recipient_id === user.id); const outgoing = messages.filter((m) => m.sender_id === user.id);
  return <SafeAreaView style={styles.safe} edges={['top']}><ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
    <ScreenTitle title="Your Nest" subtitle={`@${profile?.username ?? ''}`} />
    <Card style={styles.hero}><View style={{ flex: 1 }}><Text style={styles.eyebrow}>BIRDPOST</Text><Text style={styles.heroTitle}>Messages worth waiting for.</Text><Text style={styles.heroText}>Send a sealed letter and watch its bird cross the map.</Text></View><Text style={{ fontSize: 54 }}>🪺</Text></Card>
    <Button title="Write a letter" onPress={() => router.push('/compose')} />
    <Text style={styles.section}>Incoming</Text>{incoming.length ? <View style={styles.list}>{incoming.map((m) => <MessageCard key={m.id} message={m} myId={user.id} now={now} onPress={() => router.push(`/flight/${m.id}`)} />)}</View> : <EmptyState emoji="🌤️" title="Quiet skies" text="When a friend sends you a bird, its journey will appear here." />}
    <Text style={styles.section}>Sent birds</Text>{outgoing.length ? <View style={styles.list}>{outgoing.map((m) => <MessageCard key={m.id} message={m} myId={user.id} now={now} onPress={() => router.push(`/flight/${m.id}`)} />)}</View> : <EmptyState emoji="🕊️" title="Your birds are resting" text="Write your first letter and send one on a journey." />}
  </ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.cream }, content: { padding: 18, paddingBottom: 30 }, hero: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.sky, marginBottom: 14 }, eyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1.7, color: colors.mossDark }, heroTitle: { fontSize: 22, fontWeight: '900', color: colors.ink, marginTop: 5 }, heroText: { color: colors.muted, lineHeight: 19, marginTop: 6 }, section: { fontSize: 18, fontWeight: '900', color: colors.ink, marginTop: 24, marginBottom: 10 }, list: { gap: 10 } });

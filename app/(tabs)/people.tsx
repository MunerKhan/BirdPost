import React, { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, EmptyState, Field, ScreenTitle } from '@/components/ui';
import { colors } from '@/lib/theme';
import { listFriends, listIncomingFriendRequests, removeFriend, respondFriendRequest, searchPeople, sendFriendRequest } from '@/lib/api';
import type { Friend, FriendRequest, Profile } from '@/types';

export default function PeopleScreen() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Pick<Profile, 'id' | 'username' | 'display_name' | 'bio'>[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [friendRows, requestRows] = await Promise.all([listFriends(), listIncomingFriendRequests()]);
      setFriends(friendRows);
      setRequests(requestRows);
    } catch (error: any) {
      Alert.alert('Could not load people', error.message ?? 'Please try again.');
    } finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function doSearch() {
    try { setResults(await searchPeople(query)); }
    catch (error: any) { Alert.alert('Search failed', error.message ?? 'Please try again.'); }
  }

  async function add(username: string) {
    try {
      await sendFriendRequest(username);
      Alert.alert('Bird request sent', `@${username} can accept it from their People tab.`);
    } catch (error: any) { Alert.alert('Could not send request', error.message ?? 'Please try again.'); }
  }

  async function respond(id: string, response: 'accepted' | 'declined') {
    try { await respondFriendRequest(id, response); await load(); }
    catch (error: any) { Alert.alert('Could not update request', error.message ?? 'Please try again.'); }
  }

  function confirmRemove(friend: Friend) {
    Alert.alert('Remove friend?', `You and @${friend.username} will need a new friend request before sending more birds.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        try { await removeFriend(friend.id); await load(); }
        catch (error: any) { Alert.alert('Could not remove friend', error.message ?? 'Please try again.'); }
      } },
    ]);
  }

  return <SafeAreaView style={styles.safe} edges={['top']}><ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />} keyboardShouldPersistTaps="handled">
    <ScreenTitle title="People" subtitle="BirdPost messages travel only between accepted friends." />
    <Card>
      <Text style={styles.heading}>Find a friend</Text>
      <View style={{ gap: 10 }}><Field value={query} onChangeText={setQuery} autoCapitalize="none" placeholder="Search @username" onSubmitEditing={doSearch} /><Button title="Search" onPress={doSearch} variant="secondary" /></View>
      {results.length ? <View style={{ gap: 9, marginTop: 13 }}>{results.map((person) => <View key={person.id} style={styles.person}><View style={{ flex: 1 }}><Text style={styles.personName}>{person.display_name}</Text><Text style={styles.handle}>@{person.username}</Text></View><Pressable onPress={() => add(person.username)} style={styles.smallButton}><Text style={styles.smallText}>Add</Text></Pressable></View>)}</View> : null}
    </Card>

    {requests.length ? <><Text style={styles.section}>Requests</Text><View style={{ gap: 10 }}>{requests.map((request) => <Card key={request.id}><Text style={styles.personName}>{request.sender_display_name}</Text><Text style={styles.handle}>@{request.sender_username}</Text><View style={styles.actions}><View style={{ flex: 1 }}><Button title="Accept" onPress={() => respond(request.id, 'accepted')} /></View><View style={{ flex: 1 }}><Button title="Decline" onPress={() => respond(request.id, 'declined')} variant="secondary" /></View></View></Card>)}</View></> : null}

    <Text style={styles.section}>Friends</Text>
    {friends.length ? <View style={{ gap: 10 }}>{friends.map((friend) => <Card key={friend.id}><View style={styles.person}><View style={{ flex: 1 }}><Text style={styles.personName}>{friend.display_name}</Text><Text style={styles.handle}>@{friend.username}{friend.nest_city ? ` · ${friend.nest_city}` : ''}</Text></View></View><View style={styles.actions}><View style={{ flex: 1 }}><Button title="Write" onPress={() => router.push({ pathname: '/compose', params: { recipientId: friend.id } })} /></View><View style={{ flex: 1 }}><Button title="Remove" onPress={() => confirmRemove(friend)} variant="secondary" /></View></View></Card>)}</View> : <EmptyState emoji="🪶" title="No friends yet" text="Search for someone by username and send a friend request." />}
  </ScrollView></SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 18, paddingBottom: 34, gap: 12 },
  heading: { fontSize: 18, fontWeight: '900', color: colors.ink, marginBottom: 12 },
  section: { fontSize: 18, fontWeight: '900', color: colors.ink, marginTop: 12 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  personName: { fontSize: 16, fontWeight: '800', color: colors.ink },
  handle: { color: colors.muted, marginTop: 2 },
  smallButton: { backgroundColor: colors.mossDark, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 12 },
  smallText: { color: colors.white, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
});

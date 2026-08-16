import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Field, ScreenTitle } from '@/components/ui';
import { colors } from '@/lib/theme';
import { roundNestCoordinate } from '@/lib/geo';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

export default function Onboarding() {
  const { user, profile, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.display_name === 'New Birdkeeper' ? '' : profile?.display_name ?? '');
  const [username, setUsername] = useState(profile?.username?.startsWith('bird_') ? '' : profile?.username ?? '');
  const [city, setCity] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [busy, setBusy] = useState(false);

  async function useCurrentArea() {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') return Alert.alert('Location not granted', 'You can enter your city manually instead.');
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const latitude = roundNestCoordinate(pos.coords.latitude); const longitude = roundNestCoordinate(pos.coords.longitude);
      const places = await Location.reverseGeocodeAsync({ latitude, longitude }); const place = places[0];
      const label = [place?.city, place?.region, place?.country].filter(Boolean).slice(0, 2).join(', ');
      setCoords({ latitude, longitude }); setCity(label || 'Approximate Nest');
    } catch (error: any) { Alert.alert('Could not find your area', error.message ?? 'Enter your city manually.'); }
  }

  async function locateTypedCity() {
    if (!city.trim()) return;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (Platform.OS === 'android' && permission.status !== 'granted') return Alert.alert('Permission required', 'Android requires location permission to geocode a city.');
      const found = await Location.geocodeAsync(city.trim());
      if (!found[0]) return Alert.alert('City not found', 'Try adding your state, province, or country.');
      setCoords({ latitude: roundNestCoordinate(found[0].latitude), longitude: roundNestCoordinate(found[0].longitude) });
      Alert.alert('Nest located', 'BirdPost will save only a rounded, approximate coordinate.');
    } catch (error: any) { Alert.alert('Could not locate city', error.message ?? 'Please try again.'); }
  }

  async function finish() {
    if (!user || !displayName.trim() || !username.trim() || !city.trim() || !coords) return Alert.alert('Finish your nest', 'Add a name, username, and approximate Nest location.');
    const normalized = username.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9_]{3,24}$/.test(normalized)) return Alert.alert('Invalid username', 'Use 3–24 lowercase letters, numbers, or underscores.');
    try {
      setBusy(true);
      const { error: profileError } = await supabase.from('profiles').update({ username: normalized, display_name: displayName.trim(), onboarding_completed: true }).eq('id', user.id);
      if (profileError) throw profileError;
      const { error: nestError } = await supabase.from('nests').upsert({ user_id: user.id, label: 'Home Nest', city: city.trim(), latitude: coords.latitude, longitude: coords.longitude });
      if (nestError) throw nestError;
      await refreshProfile(); router.replace('/(tabs)/nest');
    } catch (error: any) { Alert.alert('Could not save your Nest', error.message?.includes('duplicate') ? 'That username is already taken.' : (error.message ?? 'Please try again.')); }
    finally { setBusy(false); }
  }

  return <SafeAreaView style={styles.safe}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"><ScreenTitle title="Welcome to BirdPost" subtitle="Set up your identity and the approximate Nest your birds fly to and from." /><Field label="Display name" value={displayName} onChangeText={setDisplayName} placeholder="Your name" /><Field label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" placeholder="@muner" /><Card><Text style={styles.cardTitle}>Your Nest</Text><Text style={styles.note}>For privacy, BirdPost rounds coordinates to roughly a city-scale area before saving them. Friends see your Nest city, not your live GPS location.</Text><Field label="City / area" value={city} onChangeText={(v) => { setCity(v); setCoords(null); }} placeholder="Baltimore, MD" /><View style={{ gap: 10 }}><Button title="Use my current area" onPress={useCurrentArea} variant="secondary" /><Button title="Locate typed city" onPress={locateTypedCity} variant="secondary" /></View>{coords ? <Text style={styles.ok}>✓ Approximate Nest ready</Text> : null}</Card><Button title="Finish setup" onPress={finish} busy={busy} /></ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.cream }, content: { padding: 22, gap: 15 }, cardTitle: { fontSize: 18, fontWeight: '800', color: colors.ink, marginBottom: 6 }, note: { color: colors.muted, lineHeight: 20, marginBottom: 14 }, ok: { color: colors.mossDark, fontWeight: '800', marginTop: 10 } });

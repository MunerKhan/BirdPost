import React, { useCallback, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Field, ScreenTitle } from '@/components/ui';
import { colors } from '@/lib/theme';
import { getMyNest } from '@/lib/api';
import { roundNestCoordinate } from '@/lib/geo';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

export default function EditProfile() {
  const { user, profile, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [city, setCity] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => {
    if (!user) return;
    setDisplayName(profile?.display_name ?? '');
    setUsername(profile?.username ?? '');
    getMyNest(user.id).then((nest) => {
      if (!nest) return;
      setCity(nest.city);
      setCoords({ latitude: Number(nest.latitude), longitude: Number(nest.longitude) });
    }).catch(() => {});
  }, [user?.id, profile?.display_name, profile?.username]));

  async function useCurrentArea() {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') return Alert.alert('Location not granted', 'You can type a city instead.');
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const latitude = roundNestCoordinate(pos.coords.latitude);
      const longitude = roundNestCoordinate(pos.coords.longitude);
      const places = await Location.reverseGeocodeAsync({ latitude, longitude });
      const place = places[0];
      setCoords({ latitude, longitude });
      setCity([place?.city, place?.region, place?.country].filter(Boolean).slice(0, 2).join(', ') || 'Approximate Nest');
    } catch (error: any) {
      Alert.alert('Could not find your area', error.message ?? 'Please type your city.');
    }
  }

  async function locateTypedCity() {
    if (!city.trim()) return;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (Platform.OS === 'android' && permission.status !== 'granted') return Alert.alert('Permission required', 'Android requires location permission to geocode a city.');
      const found = await Location.geocodeAsync(city.trim());
      if (!found[0]) return Alert.alert('City not found', 'Try adding your state, province, or country.');
      setCoords({ latitude: roundNestCoordinate(found[0].latitude), longitude: roundNestCoordinate(found[0].longitude) });
      Alert.alert('Nest located', 'Only a rounded approximate coordinate will be saved.');
    } catch (error: any) {
      Alert.alert('Could not locate city', error.message ?? 'Please try again.');
    }
  }

  async function save() {
    if (!user || !displayName.trim() || !username.trim() || !city.trim() || !coords) return Alert.alert('Missing details', 'Complete your profile and Nest first.');
    const normalized = username.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9_]{3,24}$/.test(normalized)) return Alert.alert('Invalid username', 'Use 3–24 lowercase letters, numbers, or underscores.');
    try {
      setBusy(true);
      const { error: profileError } = await supabase.from('profiles').update({ display_name: displayName.trim(), username: normalized }).eq('id', user.id);
      if (profileError) throw profileError;
      const { error: nestError } = await supabase.from('nests').upsert({ user_id: user.id, label: 'Home Nest', city: city.trim(), latitude: coords.latitude, longitude: coords.longitude });
      if (nestError) throw nestError;
      await refreshProfile();
      router.back();
    } catch (error: any) {
      Alert.alert('Could not save', error.message?.includes('duplicate') ? 'That username is already taken.' : (error.message ?? 'Please try again.'));
    } finally { setBusy(false); }
  }

  return <SafeAreaView style={styles.safe} edges={['bottom']}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"><ScreenTitle title="Edit profile" subtitle="Change your public name, username, or approximate Home Nest." /><Field label="Display name" value={displayName} onChangeText={setDisplayName} /><Field label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" /><Card><Text style={styles.title}>Home Nest</Text><Text style={styles.note}>Friends can see your Nest city and the rounded coordinates are used only to calculate/animate bird travel.</Text><Field label="City / area" value={city} onChangeText={(v) => { setCity(v); setCoords(null); }} placeholder="Baltimore, MD" /><Button title="Locate typed city" onPress={locateTypedCity} variant="secondary" /><Button title="Use my current area" onPress={useCurrentArea} variant="secondary" /></Card><Button title="Save changes" onPress={save} busy={busy} disabled={!displayName.trim() || !username.trim() || !city.trim() || !coords} /></ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.cream }, content: { padding: 18, paddingBottom: 34, gap: 13 }, title: { fontSize: 18, fontWeight: '900', color: colors.ink }, note: { color: colors.muted, lineHeight: 20, marginTop: 6, marginBottom: 8 } });

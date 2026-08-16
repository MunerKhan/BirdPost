import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Field, Button } from '@/components/ui';
import { colors } from '@/lib/theme';
import { supabase } from '@/lib/supabase';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    try { setBusy(true); const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password }); if (error) throw error; router.replace('/'); }
    catch (error: any) { Alert.alert('Could not sign in', error.message ?? 'Please try again.'); }
    finally { setBusy(false); }
  }
  return <SafeAreaView style={styles.safe}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <View style={styles.logo}><Text style={{ fontSize: 42 }}>🕊️</Text></View><Text style={styles.brand}>BirdPost</Text><Text style={styles.tagline}>Messages worth waiting for.</Text>
    <View style={{ height: 28 }} /><Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com" /><Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" />
    <Button title="Sign in" onPress={submit} busy={busy} disabled={!email || !password} />
    <Text style={styles.switch}>New to BirdPost? <Link href="/(auth)/sign-up" style={styles.link}>Create an account</Link></Text>
  </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.cream }, content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 14 }, logo: { width: 82, height: 82, borderRadius: 25, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }, brand: { textAlign: 'center', fontSize: 34, fontWeight: '900', color: colors.ink }, tagline: { textAlign: 'center', color: colors.muted, fontSize: 16 }, switch: { textAlign: 'center', color: colors.muted, marginTop: 8 }, link: { color: colors.mossDark, fontWeight: '800' } });

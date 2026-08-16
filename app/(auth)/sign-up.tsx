import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Field, Button, ScreenTitle } from '@/components/ui';
import { colors } from '@/lib/theme';
import { supabase } from '@/lib/supabase';

export default function SignUp() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [busy, setBusy] = useState(false);
  async function submit() {
    if (password.length < 8) return Alert.alert('Use a stronger password', 'Please use at least 8 characters.');
    if (password !== confirm) return Alert.alert('Passwords do not match');
    try { setBusy(true); const { data, error } = await supabase.auth.signUp({ email: email.trim(), password }); if (error) throw error; if (!data.session) { Alert.alert('Check your email', 'Open the verification email, then come back and sign in.'); router.replace('/(auth)/sign-in'); } else router.replace('/'); }
    catch (error: any) { Alert.alert('Could not create account', error.message ?? 'Please try again.'); }
    finally { setBusy(false); }
  }
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"><ScreenTitle title="Create your nest" subtitle="Your username and approximate Nest location come next." /><Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com" /><Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="At least 8 characters" /><Field label="Confirm password" value={confirm} onChangeText={setConfirm} secureTextEntry placeholder="Repeat password" /><Button title="Create account" onPress={submit} busy={busy} disabled={!email || !password || !confirm} /><Text style={styles.switch}>Already have an account? <Link href="/(auth)/sign-in" style={styles.link}>Sign in</Link></Text></ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
const styles = StyleSheet.create({ content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 14 }, switch: { textAlign: 'center', color: colors.muted }, link: { color: colors.mossDark, fontWeight: '800' } });

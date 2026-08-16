import React, { useCallback, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, ScreenTitle } from '@/components/ui';
import { colors } from '@/lib/theme';
import { getMyNest } from '@/lib/api';
import { registerPushToken } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import type { Nest } from '@/types';
export default function ProfileScreen(){ const {user,profile}=useAuth(); const [nest,setNest]=useState<Nest|null>(null); useFocusEffect(useCallback(()=>{ if(user) getMyNest(user.id).then(setNest).catch(()=>{}); },[user?.id])); if(!user)return null; async function notifications(){ try{const result=await registerPushToken(user.id); Alert.alert(result.ok?'Notifications enabled':'Not enabled',result.ok?'BirdPost can notify you when a bird arrives.':result.reason);}catch(e:any){Alert.alert('Could not enable notifications',e.message);} } async function signout(){await supabase.auth.signOut(); router.replace('/');} return <SafeAreaView style={styles.safe} edges={['top']}><ScrollView contentContainerStyle={styles.content}><ScreenTitle title={profile?.display_name??'Your profile'} subtitle={`@${profile?.username??''}`} /><Card><Text style={styles.label}>HOME NEST</Text><Text style={styles.value}>{nest?.city??'Not set'}</Text><Text style={styles.note}>Stored as an approximate, rounded location—not your live position.</Text></Card><View style={{gap:10}}><Button title="Edit profile & Nest" onPress={()=>router.push('/edit-profile')} variant="secondary" /><Button title="Enable arrival notifications" onPress={notifications} variant="secondary" /><Button title="Privacy & Safety" onPress={()=>router.push('/safety')} variant="secondary" /></View><Card><Text style={styles.label}>ABOUT BIRDPOST</Text><Text style={styles.note}>BirdPost deliberately delays delivery. Recipients cannot retrieve a letter body from the backend until its server-calculated arrival time.</Text></Card><Button title="Sign out" onPress={signout} variant="secondary" /></ScrollView></SafeAreaView> }
const styles=StyleSheet.create({safe:{flex:1,backgroundColor:colors.cream},content:{padding:18,paddingBottom:34,gap:14},label:{fontSize:11,fontWeight:'900',letterSpacing:1.3,color:colors.mossDark},value:{fontSize:20,fontWeight:'900',color:colors.ink,marginTop:6},note:{color:colors.muted,lineHeight:20,marginTop:6}});

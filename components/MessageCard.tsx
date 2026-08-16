import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { birdById } from '@/lib/birds';
import { colors } from '@/lib/theme';
import { formatRemaining, messageProgress } from '@/lib/geo';
import type { MessageRow } from '@/types';

export function MessageCard({ message, myId, now, onPress }: { message: MessageRow; myId: string; now: number; onPress: () => void }) {
  const incoming = message.recipient_id === myId;
  const other = incoming ? message.sender : message.recipient;
  const progress = messageProgress(message.sent_at, message.arrives_at, now);
  const bird = birdById(message.bird_type);
  const arrived = progress >= 1;

  return <Pressable onPress={onPress} style={styles.card}>
    <View style={styles.avatar}><Text style={{ fontSize: 21 }}>{bird.emoji}</Text></View>
    <View style={{ flex: 1, gap: 5 }}>
      <View style={styles.row}><Text style={styles.name}>{other?.display_name ?? other?.username ?? 'BirdPost user'}</Text><Text style={styles.time}>{arrived ? 'Delivered' : formatRemaining(message.arrives_at, now)}</Text></View>
      <Text style={styles.sub}>{incoming ? (arrived ? 'A sealed letter is waiting for you' : `${bird.name} is flying toward your nest`) : (arrived ? `${bird.name} completed the delivery` : `${bird.name} is carrying your letter`)}</Text>
      {!arrived ? <View style={styles.track}><View style={[styles.fill, { width: `${Math.max(4, progress * 100)}%` }]} /></View> : null}
    </View>
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: 18, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  name: { flex: 1, fontWeight: '800', fontSize: 16, color: colors.ink },
  time: { fontSize: 12, color: colors.muted, fontWeight: '700' },
  sub: { fontSize: 13, color: colors.muted },
  track: { height: 5, borderRadius: 999, backgroundColor: colors.line, overflow: 'hidden', marginTop: 2 },
  fill: { height: '100%', backgroundColor: colors.mossDark, borderRadius: 999 },
});

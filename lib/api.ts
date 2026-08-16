import { supabase } from './supabase';
import type { Friend, FriendRequest, MessageRow, Nest, Profile } from '@/types';

export async function getMyProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

export async function getMyNest(userId: string): Promise<Nest | null> {
  const { data, error } = await supabase.from('nests').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data as Nest | null;
}

export async function listMessages(): Promise<MessageRow[]> {
  const { data, error } = await supabase
    .from('messages')
    .select(`*, sender:profiles!messages_sender_id_fkey(id,username,display_name), recipient:profiles!messages_recipient_id_fkey(id,username,display_name)`)
    .order('sent_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as unknown as MessageRow[];
}

export async function getMessage(id: string): Promise<MessageRow> {
  const { data, error } = await supabase
    .from('messages')
    .select(`*, sender:profiles!messages_sender_id_fkey(id,username,display_name), recipient:profiles!messages_recipient_id_fkey(id,username,display_name)`)
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as unknown as MessageRow;
}

export async function getMessageBody(messageId: string): Promise<string | null> {
  const { data, error } = await supabase.from('message_bodies').select('body').eq('message_id', messageId).maybeSingle();
  if (error) throw error;
  return data?.body ?? null;
}

export async function listFriends(): Promise<Friend[]> {
  const { data, error } = await supabase.rpc('list_friends');
  if (error) throw error;
  return (data ?? []) as Friend[];
}

export async function listIncomingFriendRequests(): Promise<FriendRequest[]> {
  const { data, error } = await supabase.rpc('list_incoming_friend_requests');
  if (error) throw error;
  return (data ?? []) as FriendRequest[];
}

export async function searchPeople(query: string): Promise<Pick<Profile, 'id' | 'username' | 'display_name' | 'bio'>[]> {
  const trimmed = query.trim().replace(/^@/, '');
  if (trimmed.length < 2) return [];
  const { data, error } = await supabase.rpc('search_people', { p_query: trimmed });
  if (error) throw error;
  return data ?? [];
}

export async function sendFriendRequest(username: string) {
  const { error } = await supabase.rpc('send_friend_request', { p_username: username.replace(/^@/, '') });
  if (error) throw error;
}

export async function respondFriendRequest(requestId: string, response: 'accepted' | 'declined') {
  const { error } = await supabase.rpc('respond_friend_request', { p_request_id: requestId, p_response: response });
  if (error) throw error;
}

export async function sendBird(recipientId: string, body: string, birdType: string, demo = false) {
  const { data, error } = await supabase.rpc('send_bird', {
    p_recipient_id: recipientId,
    p_body: body,
    p_bird_type: birdType,
    p_demo: demo,
  });
  if (error) throw error;
  const messageId = data as string;
  // Dispatch push is best-effort; a push-service outage must never roll back a letter already accepted by the server.
  supabase.functions.invoke('notify-dispatch', { body: { messageId } }).then(({ error: pushError }) => {
    if (pushError) console.warn('Dispatch notification failed', pushError.message);
  }).catch((pushError) => console.warn('Dispatch notification failed', pushError));
  return messageId;
}

export async function blockUser(userId: string) {
  const { error } = await supabase.rpc('block_user', { p_target_id: userId });
  if (error) throw error;
}

export async function removeFriend(userId: string) {
  const { error } = await supabase.rpc('remove_friend', { p_target_id: userId });
  if (error) throw error;
}

export async function reportMessage(messageId: string, userId: string, reason: string, details = '') {
  const { error } = await supabase.from('reports').insert({
    reported_user_id: userId,
    message_id: messageId,
    reason,
    details,
  });
  if (error) throw error;
}

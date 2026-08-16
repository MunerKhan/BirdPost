import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return new Response('Unauthorized', { status: 401 });

    const { messageId } = await req.json();
    if (typeof messageId !== 'string') return Response.json({ error: 'messageId is required' }, { status: 400 });

    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) return new Response('Unauthorized', { status: 401 });

    const admin = createClient(url, serviceRole);
    const { data: message, error: messageError } = await admin
      .from('messages')
      .select('id,sender_id,recipient_id,bird_type,arrives_at')
      .eq('id', messageId)
      .single();
    if (messageError || !message || message.sender_id !== user.id) return new Response('Forbidden', { status: 403 });

    const { data: tokens, error: tokenError } = await admin.from('push_tokens').select('token').eq('user_id', message.recipient_id);
    if (tokenError) throw tokenError;

    const birdEmoji: Record<string, string> = { pigeon: '🕊️', falcon: '🦅', owl: '🦉', duck: '🦆' };
    const payloads = (tokens ?? []).map(({ token }) => ({
      to: token,
      sound: 'default',
      title: `A bird is heading your way ${birdEmoji[message.bird_type] ?? '🕊️'}`,
      body: 'A sealed BirdPost letter has been dispatched. Track its journey in your Nest.',
      data: { url: `/flight/${message.id}` },
    }));

    if (payloads.length) {
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloads),
      });
      if (!response.ok) throw new Error(`Expo push failed: ${await response.text()}`);
    }

    return Response.json({ ok: true, sent: payloads.length });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 });
  }
});

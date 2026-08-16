import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  try {
    const cronSecret = Deno.env.get('CRON_SECRET');
    if (!cronSecret || req.headers.get('x-cron-secret') !== cronSecret) return new Response('Unauthorized', { status: 401 });
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: due, error } = await supabase.from('messages').select('id,recipient_id').lte('arrives_at', new Date().toISOString()).is('notified_at', null).limit(100);
    if (error) throw error;
    for (const message of due ?? []) {
      const { data: tokens } = await supabase.from('push_tokens').select('token').eq('user_id', message.recipient_id);
      const payloads = (tokens ?? []).map(({ token }) => ({ to: token, sound: 'default', title: 'Your bird has arrived 🕊️', body: 'A sealed letter is waiting at your Nest.', data: { url: `/letter/${message.id}` } }));
      if (payloads.length) {
        const response = await fetch('https://exp.host/--/api/v2/push/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payloads) });
        if (!response.ok) console.error('Expo push failed', await response.text());
      }
      await supabase.from('messages').update({ notified_at: new Date().toISOString() }).eq('id', message.id);
    }
    return Response.json({ ok: true, processed: due?.length ?? 0 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 });
  }
});

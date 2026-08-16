# BirdPost deployment and beta test checklist

## Current status

The included `.env` is already connected to the BirdPost Supabase beta project. As of August 16, 2026, the database migrations are applied, `delete-account` and `deliver-due-notifications` Edge Functions are deployed, the notification delivery cron job runs once per minute, and server-side demo flights are enabled for private testing.

The app sends `p_demo=true` while `EXPO_PUBLIC_DEMO_FLIGHTS=true`, so beta deliveries take about 75 seconds. Before a public/TestFlight production rollout, set both the client flag and backend `demo_flights_enabled` setting to false.

## Run on iPhone now

```bash
npm install
npx expo install --fix
npx expo-doctor
npx expo start --tunnel
```

Create two accounts on two devices (or sign out/in between two test accounts), complete Nest setup, add each other by username, accept the request, and send a bird. The recipient should see the same server-generated ETA and cannot retrieve the message body until arrival.

## Remote push notifications

Remote push should be tested in an EAS development build rather than relying on Expo Go. Configure EAS:

```bash
npm install -g eas-cli
eas login
eas build:configure
```

Copy the generated project ID into `.env` as `EXPO_PUBLIC_EAS_PROJECT_ID`, then build:

```bash
eas build --platform ios --profile development
```

Install the development build on your iPhone, start Metro, then enable notifications from the Profile tab.

## Production / TestFlight later

1. Change `EXPO_PUBLIC_DEMO_FLIGHTS=false`.
2. In Supabase set `public.app_settings.demo_flights_enabled` to `false`.
3. Replace placeholder support/privacy contact text and host `public/privacy.html` and `public/support.html` on stable HTTPS URLs.
4. Set those URLs in `.env`.
5. Run a two-device regression test and review Supabase security/performance advisors.
6. Build/submit:

```bash
eas build --platform ios --profile production
eas submit --platform ios --profile production
```

## Recreating the backend in another Supabase project

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
supabase functions deploy delete-account
supabase functions deploy deliver-due-notifications
```

Then configure a protected once-per-minute invocation of `deliver-due-notifications`. The checked-in function expects a `CRON_SECRET` environment secret. Do not put service-role credentials or cron secrets in the mobile app.

## Private-beta hardening already included

- Row Level Security for user data
- backend-enforced delayed message-body access
- server-generated arrival time
- accepted-friend-only messaging
- block/report actions
- starter content filtering
- 30 dispatches/hour sender limit
- in-app account deletion
- approximate Nest location rather than live tracking

Before a large public launch, add a real moderation/support workflow, stronger abuse detection/rate limiting, monitoring/backups, terms/community guidelines, and audited end-to-end encryption if BirdPost will be marketed as private/secure messaging.

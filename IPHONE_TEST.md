# BirdPost iPhone beta test

## Fastest core test (Expo Go)

Expo Go can test signup, profiles/Nests, friend requests, real backend messages, delayed delivery enforcement, Realtime refresh, and the map. Remote push notifications are intentionally skipped in Expo Go.

1. Deploy the Supabase backend using `DEPLOYMENT.md`.
2. Copy `.env.example` to `.env` and fill in the Supabase URL/publishable key.
3. Enable the server's temporary 75-second demo mode:

```sql
update public.app_settings set value='true' where key='demo_flights_enabled';
```

4. Set this locally:

```text
EXPO_PUBLIC_DEMO_FLIGHTS=true
```

5. Run:

```bash
npm install
npx expo install --fix
npx expo-doctor
npx expo start --tunnel --clear
```

6. Use two accounts on two clients (two iPhones is ideal; an iPhone plus an iOS Simulator/another tester also works). Complete onboarding for both.
7. Account A searches Account B's username and sends a request. Account B accepts.
8. A sends B a bird. Both should see the same server-generated `sent_at` / `arrives_at` flight, while B's letter body remains inaccessible until arrival.
9. After about 75 seconds, B should be able to open the letter.
10. Test report, block, remove friend, edit Nest, sign out/in, and account deletion.

When finished, set both demo switches back to false.

## Push notification test

Remote push notifications require a native EAS build. Configure EAS, build the `development` profile, install that build on a physical iPhone, and enable notifications from the Profile tab. Test both:

- dispatch notification: "A bird is heading your way"
- arrival notification: "Your bird has arrived"

The scheduled arrival worker runs once per minute, so an arrival push can occur shortly after the exact in-app arrival timestamp.

## Before inviting outside testers

- Replace placeholder support/privacy information and host those pages on HTTPS.
- Turn demo flights off.
- Review the moderation terms and create a real process for reviewing the `reports` table.
- Use a separate Supabase project for development/testing versus future production data.

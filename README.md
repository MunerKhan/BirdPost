# BirdPost

BirdPost is a deliberately slow messaging app: write a sealed letter, choose a digital bird, and watch it travel on a map. Delivery time is calculated on the server from the sender's and recipient's approximate Nest locations and the chosen bird's speed. The recipient can track the journey but cannot retrieve the message body until arrival.

## What this build contains

- Email/password signup and sign-in with Supabase Auth
- Username/profile onboarding
- Approximate Nest location setup (coordinates are rounded before upload)
- Username search, friend requests, accept/decline, friendships
- Four birds with different real delivery speeds
- Server-controlled dispatch and arrival timestamps
- Map-based live flight progress
- Backend-enforced sealed letters (`message_bodies` RLS hides body until arrival)
- Realtime refresh of message metadata
- Push-token registration and arrival notification worker
- Blocking, message reporting, starter content filter
- In-app account deletion
- App Store privacy/support starter pages
- EAS development/preview/production configuration

## First local run

1. This archive already contains a `.env` connected to the BirdPost Supabase beta backend. The key in it is a public/publishable client key; server credentials are not included.
2. Install dependencies:

```bash
npm install
npx expo install --fix
npx expo-doctor
```

3. The beta database schema, Row Level Security, Edge Functions, and once-per-minute delivery notification job are already deployed. See `DEPLOYMENT.md` for how to recreate or move the backend later.
4. Start the app:

```bash
npx expo start --tunnel
```

Expo Go is fine for the core UI/auth/database/map flow. Remote push notifications require an EAS development build/TestFlight build.

## Security model

The publishable Supabase key is intentionally used in the mobile app. Database access is protected with Row Level Security. The service-role key exists only in Supabase Edge Functions. Message content is not end-to-end encrypted in this version; it is protected by backend access controls, and the recipient's RLS policy only exposes the body at/after `arrives_at`.

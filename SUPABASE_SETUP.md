# Supabase setup for NEXO

1. Create a project at https://supabase.com/dashboard.
2. Open **SQL Editor**, paste and run `database/schema.sql`.
3. Open **Project Settings → API** (or **Data API**) and copy the Project URL and publishable/anon key.
4. Put those two public values in `supabase-config.js`. Never use the `service_role` secret in browser code or GitHub.
5. Enable email authentication in **Authentication → Providers → Email**. Configure the allowed redirect URL for the deployed NEXO site.
6. Reload the site. The app will use Supabase for shared posts, sign-in and reports when the configuration is present. Without it, it remains in clearly labeled local demo mode.

## Important
- The browser key is public by design; Row Level Security (RLS) is the protection boundary.
- Do not disable RLS.
- Email confirmation settings may require users to confirm their address before signing in.
- This first integration does not include private messaging, staff moderation console, abuse-rate limiting, or secure private contact exchange. Do not launch publicly until those are implemented and tested.

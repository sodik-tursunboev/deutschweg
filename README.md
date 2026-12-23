<img src="public/icons/icon-192.png" width="96" alt="Deutschweg icon">

# Deutschweg

A web app for learning German from A1 to B2, for Russian speakers: basics, vocabulary, reading, listening, speaking, writing and a chat tutor. Next.js 16, React 19, Tailwind, Supabase, free-tier AI models.

## Run it

1. Create a free Supabase project. In the SQL editor, change the password line in `supabase_setup.sql`, then run the file.
2. Copy `.env.example` to `.env.local` and fill it in. AI keys: `GEMINI_API_KEY` and/or `GROQ_API_KEY`.
3. `npm install && npm run dev`, or import the repository into Vercel.

## Security model

- No database key reaches the browser. The client talks to `/api/data`, which checks the session, a table and column whitelist, and rate limits.
- Login cookies are signed (HMAC-SHA256) and expire, so they can't be forged by hand.
- Passwords are bcrypt-hashed in Postgres; ten wrong tries lock the login for 15 minutes.
- Each successful login is recorded (device, city, IP) on a PIN-protected page. Tell the people who use your copy.

## Design

The robot is a live Three.js model (`lib/sara3d`); `lib/look.js` sets her outfit and colours. Devices without WebGL get still pictures. Icons: Phosphor Icons (MIT). 3D pictures in `public/art`: Microsoft Fluent Emoji (MIT, see `LICENSE.txt`).

The learner's name in the app is a placeholder.

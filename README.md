# Zeyyar Ro7k - Team Goal Tracking App

A Next.js 14 application for tracking team goals, managing tasks, and monitoring contributions.

## Features

- 🎯 **Goal Management**: Set and track team goals with visual Money Bag progress
- 👥 **Team Management**: Admin (Lali) can manage team members
- ✅ **Task Management**: Create, assign, and track tasks with proof uploads
- 📊 **Real-time Updates**: Live data synchronization using Supabase subscriptions
- 🎉 **Goal Completion**: Automatic celebration and history tracking
- 📱 **WhatsApp Reminders**: Smart reminder system for task deadlines
- 📜 **History Page**: View all achieved goals with contributor breakdowns

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **Real-time**: Supabase Realtime

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Supabase

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Run the SQL schema from `supabase/schema.sql` in your Supabase SQL Editor
3. Create a storage bucket named `proofs` with public access
4. Get your Supabase URL and Anon Key from Project Settings > API

### 3. Configure Environment Variables

Create a `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
CRON_SECRET=your_random_secret_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Configure Admin User

Update the admin email/username in `lib/utils/admin.ts`:

```typescript
const ADMIN_EMAIL = 'lali@zeyyar.com'; // Change to Lali's actual email
const ADMIN_USERNAME = 'lali'; // Change to Lali's actual username
```

### 5. Add Sound File (Optional)

Create a `public/sounds/coin.mp3` file for the coin sound effect when money is added. If the file doesn't exist, the app will work without sound.

### 6. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Testing the App

For detailed testing instructions, see:
- **[TESTING_GUIDE.md](./TESTING_GUIDE.md)** - Comprehensive testing guide
- **[TEST_QUICK_START.md](./TEST_QUICK_START.md)** - Quick 15-minute test setup

## Admin Features (Lali Only)

- **Set/Reset Goals**: Only Lali can create or update goals
- **Remove Team Members**: Only Lali can remove members from the team
- **Goal Management**: Full control over goal settings and target amounts

## WhatsApp Reminders Setup

The app includes API routes for WhatsApp reminders:

- `GET /api/reminders` - Get reminder links for tasks due in 1 hour
- `GET /api/reminders/cron` - Cron endpoint (requires CRON_SECRET)

To set up automated reminders:

1. Add a `phone_number` field to the `users` table
2. Set up a cron job (Vercel Cron, GitHub Actions, etc.) to call `/api/reminders/cron`
3. Integrate with WhatsApp Business API (Twilio, Meta, etc.) to send messages

For now, the API generates `wa.me` links that can be used manually.

## Fine Tracking

The app automatically tracks fines for overdue tasks:

- `POST /api/fines/check-overdue` - Check for overdue tasks and record fines (requires CRON_SECRET)
- Fines are automatically added to the active goal's current amount
- Default fine amount is 1000 DZD (adjustable in the API route)

Set up a cron job to check for overdue tasks periodically (e.g., every hour).

## Database Schema

The app uses the following main tables:

- `users` - User profiles with admin flags
- `goals` - Active goals
- `goals_history` - Completed goals
- `goal_contributors` - Contributors to each goal
- `tasks` - Task management
- `team_members` - Team membership
- `lateness_records` - Fine tracking

## Real-time Features

All data updates in real-time using Supabase subscriptions:
- Goal progress
- Task status
- Team members
- History updates

## Project Structure

```
├── app/
│   ├── api/          # API routes
│   ├── history/      # History page
│   ├── login/        # Authentication
│   ├── tasks/        # Tasks page
│   └── page.tsx      # Dashboard
├── components/       # React components
├── lib/             # Utilities and types
├── supabase/        # Database schema
└── public/          # Static assets
```

## License

MIT

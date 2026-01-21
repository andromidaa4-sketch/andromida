# Quick Start Testing Guide

## Fastest Way to Test the App

### 1. One-Time Setup (5 minutes)

```bash
# Install dependencies
npm install

# Create .env.local file
cat > .env.local << EOF
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
CRON_SECRET=test-secret-123
NEXT_PUBLIC_APP_URL=http://localhost:3000
EOF
```

### 2. Supabase Setup (5 minutes)

1. **Create Project**: [supabase.com](https://supabase.com) → New Project
2. **Run Schema**: SQL Editor → Paste `supabase/schema.sql` → Run
3. **Create Bucket**: Storage → New Bucket → Name: `proofs` → Public: ON
4. **Get Keys**: Settings → API → Copy URL and anon key to `.env.local`

### 3. Configure Admin

Edit `lib/utils/admin.ts`:
```typescript
const ADMIN_EMAIL = 'your-email@test.com'; // Your test email
```

### 4. Start App

```bash
npm run dev
```

Visit: http://localhost:3000

## Quick Test Flow

### Test 1: Register & Login (2 min)
1. Go to `/login`
2. Sign up with your email
3. Sign in

### Test 2: Set Goal as Admin (1 min)
1. Click "Set Goal"
2. Name: "Test Goal"
3. Amount: 5000
4. Submit

### Test 3: Create Task (2 min)
1. Go to `/tasks`
2. Click "Add Task"
3. Fill form and submit

### Test 4: Upload Proof (2 min)
1. Find your task
2. Click "Choose File"
3. Upload an image
4. Verify status changes to "finished"

### Test 5: Check Real-time (1 min)
1. Open app in 2 browser windows
2. Create task in Window 1
3. See it appear in Window 2 automatically

## Verify Everything Works

✅ Money Bag shows on dashboard  
✅ Tasks appear in task list  
✅ File upload completes successfully  
✅ Task status changes to "finished"  
✅ Real-time updates work  
✅ Admin can set goals  
✅ History page shows completed goals  

**Total Time: ~15 minutes for full setup + testing**

For detailed testing, see `TESTING_GUIDE.md`

# Testing Guide for Zeyyar Ro7k

This guide will help you test all features of the application step by step.

## Prerequisites

1. **Node.js** (v18 or higher) installed
2. **Supabase account** (free tier works)
3. **Git** (optional, for cloning)

## Step 1: Initial Setup

### 1.1 Install Dependencies

```bash
npm install
```

### 1.2 Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be ready (takes 1-2 minutes)

### 1.3 Run Database Schema

1. In Supabase Dashboard, go to **SQL Editor**
2. Open the file `supabase/schema.sql` from this project
3. Copy the entire contents
4. Paste into the SQL Editor
5. Click **Run** (or press Ctrl+Enter)
6. Verify all tables are created (check the Table Editor)

### 1.4 Create Storage Bucket

1. Go to **Storage** in Supabase Dashboard
2. Click **New bucket**
3. Name: `proofs`
4. **Make it public**: Toggle ON
5. Click **Create bucket**

### 1.5 Get Supabase Credentials

1. Go to **Project Settings** > **API**
2. Copy:
   - **Project URL** (NEXT_PUBLIC_SUPABASE_URL)
   - **anon/public key** (NEXT_PUBLIC_SUPABASE_ANON_KEY)

### 1.6 Configure Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
CRON_SECRET=test-secret-key-123
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 1.7 Configure Admin User

Edit `lib/utils/admin.ts` and set Lali's credentials:

```typescript
const ADMIN_EMAIL = 'lali@test.com'; // Use the email you'll register with
const ADMIN_USERNAME = 'lali'; // Or use username
```

## Step 2: Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Step 3: Testing Features

### Test 1: User Registration & Login

1. **Register as Lali (Admin)**:
   - Go to `/login`
   - Click "Don't have an account? Sign Up"
   - Email: `lali@test.com` (or your configured admin email)
   - Password: `test123456` (min 6 characters)
   - Click **Sign Up**
   - Check your email for verification (if email confirmation is enabled)
   - Sign in with the same credentials

2. **Verify Admin Status**:
   - After login, you should see "Admin" badge next to your name
   - You should see the "Team Management" section on the dashboard

3. **Register a Regular User**:
   - Logout
   - Register with a different email: `user1@test.com`
   - Sign in
   - You should NOT see the Admin badge
   - You should NOT see "Team Management" section

### Test 2: Goal Management (Admin Only)

1. **Set a Goal** (as Lali):
   - On the dashboard, click **"Set Goal"** button
   - Goal Name: `Test Goal - Desktop Decor`
   - Target Amount: `5000` DZD
   - Click **Set Goal**
   - You should see the Money Bag component appear
   - The bag should show 0 / 5000 DZD (0%)

2. **Try as Regular User**:
   - Logout and login as regular user
   - You should NOT see "Set Goal" or "Update Goal" buttons
   - You can only VIEW the goal (read-only)

### Test 3: Team Management (Admin Only)

1. **View Team Members** (as Lali):
   - On dashboard, scroll to "Team Management" section
   - You should see yourself and any other registered users

2. **Remove a Member** (as Lali):
   - Click **Remove** next to a team member (not yourself)
   - Confirm the removal
   - The member should disappear from the list

3. **Try as Regular User**:
   - Logout and login as regular user
   - You should NOT see the Team Management section

### Test 4: Task Management

1. **Create a Task** (any user):
   - Go to `/tasks` page
   - Click **Add Task**
   - Fill in:
     - Title: `Complete project documentation`
     - Description: `Write comprehensive docs`
     - Assign To: Select yourself or another user
     - Deadline: Set a date/time in the future
   - Click **Create Task**
   - Task should appear in the list

2. **View Task Details**:
   - Click on a task card
   - Verify all information is displayed correctly
   - Check deadline formatting

3. **Upload Proof** (Task Completion):
   - Find a task assigned to you
   - In the task card, you should see "Upload Proof of Completion"
   - Click **Choose File**
   - Select an image (JPG, PNG) or PDF file (under 10MB)
   - Wait for upload to complete
   - Task status should change to **"finished"**
   - You should see "Proof uploaded" with a link to view it
   - Click "View Proof" to verify the file

4. **Test File Validation**:
   - Try uploading a file larger than 10MB → Should show error
   - Try uploading an unsupported file type → Should show error
   - Upload a valid file → Should succeed

### Test 5: Money Bag & Goal Progress

1. **View Money Bag**:
   - On dashboard, you should see the animated Money Bag
   - Current amount should be 0
   - Fill percentage should be 0%

2. **Add Money to Goal** (via fines - see Test 6):
   - When fines are recorded, money is automatically added
   - The Money Bag should animate and fill up
   - You should hear a coin sound (if sound file exists)

3. **Goal Completion**:
   - Manually update goal in database to test completion:
     ```sql
     UPDATE goals 
     SET current_amount = target_amount 
     WHERE is_active = true;
     ```
   - Or create a task with a past deadline and let fines accumulate
   - When `current_amount >= target_amount`:
     - Confetti animation should appear
     - Congratulations modal should show
     - Goal should move to history
     - Current amount should reset to 0

### Test 6: Fine Tracking

1. **Create Overdue Task**:
   - Create a task with a deadline in the past
   - Wait a moment or manually trigger the fine check

2. **Manually Trigger Fine Check** (via API):
   ```bash
   curl -X POST http://localhost:3000/api/fines/check-overdue \
     -H "Authorization: Bearer test-secret-key-123"
   ```
   - Or use Postman/Thunder Client
   - Overdue tasks should be marked as "overdue"
   - Fines should be added to the goal's current_amount

3. **Verify Fine Recording**:
   - Check the goal's current_amount increased
   - Check lateness_records table in Supabase
   - Money Bag should show updated amount

### Test 7: Goal History

1. **Complete a Goal** (see Test 5)
2. **View History**:
   - Click **History** in the navigation
   - Or go to `/history`
   - You should see the completed goal
   - View contributor breakdown
   - Verify amounts and contribution types

### Test 8: Real-Time Updates

1. **Open Two Browser Windows**:
   - Window 1: Login as User 1
   - Window 2: Login as User 2 (or same user in incognito)

2. **Test Real-Time Sync**:
   - In Window 1: Create a new task
   - Window 2: Task should appear automatically (no refresh)
   - In Window 1: Upload proof for a task
   - Window 2: Status should update to "finished" automatically
   - In Window 1: Update goal (as admin)
   - Window 2: Money Bag should update automatically

### Test 9: WhatsApp Reminders

1. **Create Task with Near Deadline**:
   - Create a task with deadline in 1 hour
   - Note the task ID

2. **Test Reminder API**:
   ```bash
   curl http://localhost:3000/api/reminders
   ```
   - Should return tasks with deadlines in next hour
   - Should include WhatsApp links (wa.me format)

3. **Test Cron Endpoint**:
   ```bash
   curl -X GET http://localhost:3000/api/reminders/cron \
     -H "Authorization: Bearer test-secret-key-123"
   ```
   - Should return reminder data
   - Links can be used manually or integrated with WhatsApp API

## Step 4: Database Verification

Check your Supabase dashboard to verify data:

1. **Tables**:
   - `users` - Should have registered users
   - `goals` - Should have active goal
   - `tasks` - Should have created tasks
   - `team_members` - Should have team members
   - `goals_history` - Should have completed goals (after completion)
   - `goal_contributors` - Should have contributors (after goal completion)
   - `lateness_records` - Should have fine records

2. **Storage**:
   - Go to Storage > `proofs` bucket
   - Should see uploaded proof files

## Step 5: Common Issues & Solutions

### Issue: "User not authenticated"
- **Solution**: Make sure you're logged in and session is valid
- Clear browser cookies and login again

### Issue: "No active goal found"
- **Solution**: Create a goal as admin user (Lali)

### Issue: File upload fails
- **Solution**: 
  - Check bucket name is exactly `proofs`
  - Verify bucket is public
  - Check file size is under 10MB
  - Check file type is supported

### Issue: Real-time not working
- **Solution**: 
  - Check Supabase Realtime is enabled in project settings
  - Verify RLS policies allow SELECT operations
  - Check browser console for errors

### Issue: Admin features not showing
- **Solution**: 
  - Verify email/username matches in `lib/utils/admin.ts`
  - Check `is_admin` flag in database: `SELECT * FROM users WHERE email = 'lali@test.com'`
  - Update manually if needed: `UPDATE users SET is_admin = TRUE WHERE email = 'lali@test.com'`

## Step 6: Quick Test Checklist

- [ ] User registration works
- [ ] Login works
- [ ] Admin user (Lali) can set goals
- [ ] Regular users cannot set goals
- [ ] Admin can remove team members
- [ ] Tasks can be created
- [ ] Tasks can be assigned to users
- [ ] File upload works for task proofs
- [ ] Task status changes to "finished" after upload
- [ ] Money Bag displays correctly
- [ ] Goal completion triggers confetti
- [ ] Completed goals appear in history
- [ ] Contributors are tracked correctly
- [ ] Real-time updates work
- [ ] WhatsApp reminder API works

## Additional Testing Tips

1. **Use Browser DevTools**:
   - Check Console for errors
   - Monitor Network tab for API calls
   - Use React DevTools for component state

2. **Use Supabase Dashboard**:
   - Monitor database changes in real-time
   - Check logs for errors
   - View storage files

3. **Test Edge Cases**:
   - Very large files
   - Special characters in task names
   - Past deadlines
   - Multiple simultaneous users

Happy Testing! 🚀

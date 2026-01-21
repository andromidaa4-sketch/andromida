# Database Setup Instructions

## 1. Run the Schema

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Copy and paste the contents of `schema.sql`
4. Run the query

## 2. Create Storage Bucket

1. Go to Storage in your Supabase dashboard
2. Create a new bucket named `proofs`
3. Set it to **Public** (or configure RLS policies as needed)
4. Enable file uploads

## 3. Configure RLS Policies

The schema includes Row Level Security (RLS) policies, but you may need to adjust them based on your requirements.

## 4. Set Up Admin User

After creating your first user (Lali), update the admin status:

```sql
UPDATE users 
SET is_admin = TRUE 
WHERE email = 'lali@zeyyar.com'; -- Replace with Lali's actual email
```

Or the app will automatically set Lali as admin based on the email/username check in `lib/utils/admin.ts`.

## 5. Add Phone Numbers (Optional)

To enable WhatsApp reminders, add a `phone_number` column to the `users` table:

```sql
ALTER TABLE users ADD COLUMN phone_number TEXT;
```

Then update users with their phone numbers in international format (e.g., 213XXXXXXXXX for Algeria).

# Semaphore API Configuration Guide

## Overview
This guide explains how to configure your Supabase project to use the Semaphore SMS API.

## Prerequisites
- Semaphore account with API key: `d1ff4968A6440d6E0f55f8dcd4fba5`
- Sender name configured in Semaphore: `VWATERWORKS`
- Supabase CLI installed (for deployment)

## Step 1: Set Semaphore API Key as Supabase Secret

You need to configure the Semaphore API key as a secret in your Supabase project so the Edge Function can access it.

### Option A: Using Supabase CLI (Recommended)

1. Open your terminal in the project directory
2. Run the following command:

```bash
supabase secrets set SEMAPHORE_API_KEY=d1ff4968A6440d6E0f55f8dcd4fba5
```

3. Verify the secret was set:

```bash
supabase secrets list
```

### Option B: Using Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to **Settings** → **Edge Functions**
3. Scroll to **Secrets** section
4. Add a new secret:
   - **Name**: `SEMAPHORE_API_KEY`
   - **Value**: `d1ff4968A6440d6E0f55f8dcd4fba5`
5. Click **Save**

## Step 2: Deploy the Semaphore Edge Function

Deploy the new `send-sms-semaphore` function to your Supabase project:

```bash
supabase functions deploy send-sms-semaphore
```

This will upload the function code and make it available at:
```
https://[YOUR-PROJECT-REF].supabase.co/functions/v1/send-sms-semaphore
```

## Step 3: Remove Old IPROG Secret (Optional)

After confirming Semaphore is working, you can remove the old IPROG secret:

```bash
supabase secrets unset IPROG_API_TOKEN
```

## Step 4: Test the Integration

1. Log in to your admin panel
2. Navigate to **SMS Notifications**
3. Create a test notification:
   - Add a title (e.g., "Test Message")
   - Write a message (max 160 characters)
   - Select a barangay with test phone numbers
4. Click **Send SMS**
5. Verify the message is received with sender name "VWATERWORKS"

## Troubleshooting

### Error: "Semaphore API key not configured"
- Ensure you've set the `SEMAPHORE_API_KEY` secret (Step 1)
- Redeploy the function after setting the secret

### Error: "Invalid API Key"
- Verify the API key is correct: `d1ff4968A6440d6E0f55f8dcd4fba5`
- Check your Semaphore account is active and has credits

### Messages not received
- Verify phone numbers are in correct format: `09XXXXXXXXX`
- Check Semaphore dashboard for delivery status
- Ensure your Semaphore account has sufficient credits

### Rate Limiting
- Semaphore allows 120 API requests per minute
- If sending to many barangays, the system automatically batches numbers (up to 1,000 per request)

## API Differences: IPROG vs Semaphore

| Feature | IPROG | Semaphore |
|---------|-------|-----------|
| **Endpoint** | `https://www.iprogsms.com/api/v1/sms_messages/send_bulk` | `https://api.semaphore.co/api/v4/messages` |
| **Content Type** | `application/json` | `application/x-www-form-urlencoded` |
| **Phone Format** | `639XXXXXXXXX` | `09XXXXXXXXX` |
| **Template Required** | Yes (pre-approved) | No |
| **Rate Limit** | Not specified | 120 requests/minute |
| **Bulk Support** | Yes | Yes (up to 1,000 numbers) |

## Next Steps

After successful configuration:
1. ✅ Test with a small group first
2. ✅ Monitor the SMS logs in your database
3. ✅ Check Semaphore dashboard for delivery reports
4. ✅ Consider removing the old IPROG function once fully migrated

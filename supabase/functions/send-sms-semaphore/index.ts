import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
    // Handle CORS preflight requests
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    console.log('--- SEMAPHORE SMS FUNCTION START ---', new Date().toISOString());

    try {
        // Initialize Supabase client
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !supabaseAnonKey) {
            console.error('SUPABASE_URL or SUPABASE_ANON_KEY missing in Edge Function environment');
            throw new Error('Supabase environment variables missing');
        }

        // Use service role key if available, otherwise anon key
        const supabase = createClient(supabaseUrl, supabaseServiceKey || supabaseAnonKey);

        // Get authorization header
        const authHeader = req.headers.get('Authorization');
        if (!authHeader) {
            console.error('Missing Authorization header');
            throw new Error('Missing authorization header - request must be authenticated');
        }

        // Verify the user's JWT token
        const token = authHeader.replace('Bearer ', '');
        console.log('Verifying token with Supabase Auth...');

        const { data: { user }, error: authError } = await supabase.auth.getUser(token);

        if (authError || !user) {
            console.error('Auth verification failed:', authError);
            const detail = authError?.message || 'Invalid user session';
            throw new Error(`VERIFICATION_ERROR: ${detail}. Please try logging out and back in.`);
        }

        console.log('User verified successfully:', user.id);

        // Parse request body
        const body = await req.json().catch(e => {
            console.error('JSON parse error:', e);
            return {};
        });
        const { notificationId } = body;

        if (!notificationId) {
            console.error('Missing notificationId in body:', body);
            throw new Error('Property "notificationId" is required in request body');
        }

        console.log('Fetching notification:', notificationId);

        // Get notification details
        const { data: notification, error: notificationError } = await supabase
            .from('sms_notifications')
            .select('*')
            .eq('id', notificationId)
            .single();

        if (notificationError || !notification) {
            console.error('Notification fetch error:', notificationError);
            throw new Error(`Notification not found: ${notificationError?.message || 'Unknown error'}`);
        }

        console.log('Message to send:', notification.message);

        // Get recipients based on target barangays
        let query = supabase
            .from('barangay_contacts')
            .select('phone_number, barangay_id')
            .eq('is_active', true);

        if (notification.target_barangays && notification.target_barangays.length > 0) {
            query = query.in('barangay_id', notification.target_barangays);
        }

        const { data: contacts, error: contactsError } = await query;

        if (contactsError) {
            console.error('Contacts fetch error:', contactsError);
            throw new Error(`Failed to fetch contacts: ${contactsError.message}`);
        }

        const validRecipients = contacts?.filter(c => c.phone_number && c.phone_number.trim() !== '') || [];

        if (validRecipients.length === 0) {
            console.error('No recipients found');
            throw new Error('No recipients found with valid phone numbers in the selected barangays.');
        }

        // Get Semaphore API key from environment
        const semaphoreApiKey = Deno.env.get('SEMAPHORE_API_KEY') || '';

        console.log(`Found ${validRecipients.length} recipients. Normalizing...`);

        // Normalize phone numbers for Semaphore (Required format: 09XXXXXXXXX)
        const normalizedNumbers = validRecipients
            .map(r => {
                let num = r.phone_number.replace(/[^0-9]/g, '');
                // Convert to 09XXXXXXXXX format
                if (num.startsWith('63')) {
                    num = '0' + num.substring(2);
                } else if (num.startsWith('9') && num.length === 10) {
                    num = '0' + num;
                } else if (!num.startsWith('09')) {
                    // Invalid format, skip
                    return '';
                }
                return num.trim();
            })
            .filter((num: string) => num.length === 11 && num.startsWith('09'));

        console.log(`Normalized to ${normalizedNumbers.length} valid numbers.`);

        console.log('Semaphore API Key Presence:', !!semaphoreApiKey);
        if (semaphoreApiKey) {
            console.log('Semaphore API Key Prefix:', semaphoreApiKey.substring(0, 4) + '...');
            console.log('Semaphore API Key Length:', semaphoreApiKey.length);
        }

        if (!semaphoreApiKey) {
            console.error('SEMAPHORE_API_KEY missing in environment');
            throw new Error('Semaphore API key not configured in Supabase secrets on the server.');
        }

        // Semaphore API endpoint
        const endpoint = 'https://api.semaphore.co/api/v4/messages';

        // Sender name from Semaphore account
        const senderName = 'VWATERWORKS';

        // Build payload for form-urlencoded POST
        const params = new URLSearchParams({
            apikey: semaphoreApiKey,
            number: normalizedNumbers.join(','),
            message: notification.message,
            sendername: senderName
        });

        console.log(`Sending request to Semaphore for ${normalizedNumbers.length} numbers...`);
        console.log('Sender Name:', senderName);

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params.toString()
        });

        const result = await response.json().catch(e => {
            console.error('Semaphore JSON parse error:', e);
            return { error: 'Failed to parse Semaphore response' };
        });

        console.log('Semaphore API Response:', result);

        // Semaphore success response typically includes message_id and status
        const isSuccess = response.ok && (
            result.message_id ||
            (Array.isArray(result) && result.length > 0 && result[0].message_id)
        );

        if (isSuccess) {
            // Log success to DB
            const logInserts = normalizedNumbers.map(num => ({
                notification_id: notificationId,
                phone_number: num,
                status: 'sent',
                network: 'Unknown',
                error_message: null
            }));

            await supabase.from('sms_logs').insert(logInserts);

            // Update notification
            await supabase
                .from('sms_notifications')
                .update({
                    status: 'sent',
                    recipient_count: normalizedNumbers.length,
                    sent_at: new Date().toISOString(),
                })
                .eq('id', notificationId);

            return new Response(
                JSON.stringify({
                    success: true,
                    totalRecipients: normalizedNumbers.length,
                    successCount: normalizedNumbers.length,
                    message: 'SMS sent successfully via Semaphore',
                    semaphoreResponse: result,
                    debug: {
                        apiKeyPrefix: semaphoreApiKey.substring(0, 4),
                        apiKeyLength: semaphoreApiKey.length,
                        senderName: senderName
                    }
                }),
                {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                    status: 200,
                }
            );
        } else {
            const errorMessage = result.message || result.error || JSON.stringify(result);

            console.error('SMS Delivery Failure:', errorMessage, result);

            // Log failure to DB
            const logInserts = normalizedNumbers.map(num => ({
                notification_id: notificationId,
                phone_number: num,
                status: 'failed',
                error_message: errorMessage
            }));

            await supabase.from('sms_logs').insert(logInserts);

            return new Response(
                JSON.stringify({
                    success: false,
                    error: errorMessage,
                    semaphoreResponse: result,
                    debug: {
                        apiKeyPrefix: semaphoreApiKey?.substring(0, 4) || 'NONE',
                        apiKeyLength: semaphoreApiKey?.length || 0,
                        senderName: senderName
                    }
                }),
                {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                    status: 200,
                }
            );
        }

    } catch (error: any) {
        const fallbackToken = Deno.env.get('SEMAPHORE_API_KEY') || '';
        console.error('Edge Function Internal Error:', error.message);
        return new Response(
            JSON.stringify({
                success: false,
                error: error.message,
                debug: {
                    apiKeyPrefix: fallbackToken.substring(0, 4) || 'ERR',
                    apiKeyLength: fallbackToken.length || 0,
                    errorStack: error.stack
                }
            }),
            {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 200,
            }
        );
    }
});

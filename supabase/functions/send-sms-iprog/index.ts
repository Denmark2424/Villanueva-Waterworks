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

    console.log('--- IPROG SMS FUNCTION START ---', new Date().toISOString());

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

        // Parse request body early so we can check for adminId if auth token is invalid
        const body = await req.json().catch(e => {
            console.error('JSON parse error:', e);
            return {};
        });
        const { notificationId, senderName, phoneNumber, message, adminId } = body;

        // Get authorization header
        const authHeader = req.headers.get('Authorization');
        let authorizedUser = null;

        if (authHeader) {
            // Verify the user's JWT token
            const token = authHeader.replace('Bearer ', '');
            console.log('Attempting standard Supabase Auth verification...');

            const { data: { user }, error: authError } = await supabase.auth.getUser(token);
            if (!authError && user) {
                authorizedUser = user;
                console.log('User verified via standard Supabase Auth:', user.id);
            }
        }

        // If standard auth failed, check custom admin_users table
        if (!authorizedUser && adminId) {
            console.log('Attempting custom Admin Auth verification for ID:', adminId);
            const { data: adminUser, error: adminError } = await supabase
                .from('admin_users')
                .select('id')
                .eq('id', adminId)
                .single();

            if (!adminError && adminUser) {
                authorizedUser = { id: adminUser.id };
                console.log('User verified via custom admin_users table:', adminUser.id);
            }
        }

        if (!authorizedUser) {
            console.error('All authentication methods failed');
            throw new Error(`VERIFICATION_ERROR: unauthorized access. Please try logging out and back in.`);
        }

        // Validated State
        let messageToSend = '';
        let validRecipients: { phone_number: string, barangay_id?: string }[] = [];
        let isDirectMode = false;

        // MODE 1: Direct Transactional SMS (via phoneNumber + message)
        if (phoneNumber && message) {
            console.log('Mode: Direct Transactional SMS');
            isDirectMode = true;
            messageToSend = message;
            validRecipients = [{ phone_number: phoneNumber }];
        }
        // MODE 2: Bulk Notification (via notificationId) 
        else if (notificationId) {
            console.log('Mode: Bulk Notification via DB');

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

            messageToSend = notification.message;
            console.log('Message to send:', messageToSend);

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

            validRecipients = contacts?.filter(c => c.phone_number && c.phone_number.trim() !== '') || [];
        } else {
            throw new Error('Invalid Request: Provide either (phoneNumber + message) OR notificationId');
        }

        if (validRecipients.length === 0) {
            console.error('No recipients found');
            throw new Error('No recipients found with valid phone numbers.');
        }

        // Get IPROG API key from environment
        const iprogApiKey = Deno.env.get('IPROG_API_TOKEN') || '';

        console.log(`Found ${validRecipients.length} recipients. Normalizing...`);

        // Normalize phone numbers for IPROG (Preferred format: 639XXXXXXXXX)
        const normalizedNumbers = validRecipients
            .map(r => {
                let num = r.phone_number.replace(/[^0-9]/g, '');
                if (num.startsWith('0')) {
                    num = '63' + num.substring(1);
                } else if (num.length === 10 && !num.startsWith('63')) {
                    num = '63' + num;
                }
                return num.trim();
            })
            .filter((num: string) => num.length >= 10); // Ensure we don't have empty or short invalid numbers

        console.log(`Normalized to ${normalizedNumbers.length} valid numbers.`);

        console.log('IPROG API Token Presence:', !!iprogApiKey);
        if (iprogApiKey) {
            console.log('IPROG API Token Prefix:', iprogApiKey.substring(0, 4) + '...');
            console.log('IPROG API Token Length:', iprogApiKey.length);
        }

        if (!iprogApiKey) {
            console.error('IPROG_API_TOKEN missing in environment');
            throw new Error('IPROG API token not configured in Supabase secrets on the server.');
        }

        // IPROG Bulk SMS endpoint (matching documentation)
        const endpoint = 'https://www.iprogsms.com/api/v1/sms_messages/send_bulk';

        // TEMPORARY SENDER NAME UPDATE (Per IPROG Notice Jan 03, 2026):
        // IPROG is currently fixing their system and requires "Ka Prets" 
        // to be used as the sender_name to ensure delivery across all networks.
        const dynamicSender = "Ka Prets";
        console.log(`Standardizing sender to '${dynamicSender}' as per IPROG notice.`);

        // Build payload for JSON POST
        const payload = {
            api_token: iprogApiKey,
            phone_number: normalizedNumbers.join(','),
            message: messageToSend,
            sender_name: dynamicSender
        };

        console.log(`Sending request to IPROG via bulk endpoint for ${normalizedNumbers.length} numbers...`);

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json().catch(e => {
            console.error('IPROG JSON parse error:', e);
            return { error: 'Failed to parse IPROG response' };
        });

        console.log('IPROG API Response:', result);

        // Define success markers - include "successfully queued" as a success indicator
        const isSuccess = response.ok && (
            result.success === true ||
            result.status === 200 ||
            result.response === 'success' ||
            result.message?.toLowerCase().includes('successfully queued')
        );

        // Only flag as sample if the ID matches the sample placeholder EXACTLY
        const isSampleResponse = result.message_id === 'iSms-sample';

        if (isSuccess && !isSampleResponse) {
            // Log success to DB
            const logInserts = normalizedNumbers.map(num => ({
                notification_id: isDirectMode ? null : notificationId,
                phone_number: num,
                status: 'sent',
                network: 'Unknown',
                error_message: null
            }));

            await supabase.from('sms_logs').insert(logInserts);

            // Update notification only if in bulk mode
            if (!isDirectMode && notificationId) {
                await supabase
                    .from('sms_notifications')
                    .update({
                        status: 'sent',
                        recipient_count: normalizedNumbers.length,
                        sent_at: new Date().toISOString(),
                    })
                    .eq('id', notificationId);
            }

            return new Response(
                JSON.stringify({
                    success: true,
                    totalRecipients: normalizedNumbers.length,
                    successCount: normalizedNumbers.length,
                    message: result.message || 'Sent successfully',
                    iprogResponse: result,
                    debug: {
                        tokenPrefix: iprogApiKey.substring(0, 4),
                        tokenLength: iprogApiKey.length
                    }
                }),
                {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                    status: 200,
                }
            );
        } else {
            const errorMessage = isSampleResponse
                ? 'IPROG API Error: The server returned a SAMPLE response. This usually means your API Token is invalid or your account is in a sandbox mode.'
                : (result.message || result.error || JSON.stringify(result));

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
                    iprogResponse: result,
                    isSample: isSampleResponse,
                    debug: {
                        tokenPrefix: iprogApiKey?.substring(0, 4) || 'NONE',
                        tokenLength: iprogApiKey?.length || 0
                    }
                }),
                {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                    status: 200,
                }
            );
        }

    } catch (error: any) {
        // Try to get token info even in global catch
        const fallbackToken = Deno.env.get('IPROG_API_TOKEN') || '';
        console.error('Edge Function Internal Error:', error.message);
        return new Response(
            JSON.stringify({
                success: false,
                error: error.message,
                debug: {
                    tokenPrefix: fallbackToken.substring(0, 4) || 'ERR',
                    tokenLength: fallbackToken.length || 0,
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

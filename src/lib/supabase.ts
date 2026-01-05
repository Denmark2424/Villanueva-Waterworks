import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn('Missing Supabase URL or Key in environment variables');
}

export const supabase = createClient(SUPABASE_URL || '', SUPABASE_ANON_KEY || '');

export interface SMSNotification {
    id: string;
    title: string;
    message: string;
    target_barangays: string[];
    status: 'draft' | 'sent' | 'scheduled';
    recipient_count: number;
    created_at: string;
    sent_at?: string | null;
    created_by: string;
}

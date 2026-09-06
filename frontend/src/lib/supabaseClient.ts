import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dztookfbbpdpqahsayli.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR6dG9va2ZiYnBkcHFhaHNheWxpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk0MDU0MTQsImV4cCI6MjA5NDk4MTQxNH0.Tp8RJ1lf1NU4r91GUw6zAD-BPsGGELFiR6u0CF04l4w';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
});

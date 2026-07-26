import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Retrieve configuration from Vite environment or process environment
const metaEnv = (import.meta as any).env || {};
const supabaseUrl = metaEnv.VITE_SUPABASE_URL || (typeof process !== 'undefined' ? process.env?.VITE_SUPABASE_URL : '') || '';
const supabaseAnonKey = metaEnv.VITE_SUPABASE_ANON_KEY || (typeof process !== 'undefined' ? process.env?.VITE_SUPABASE_ANON_KEY : '') || '';

let supabaseInstance: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey && supabaseUrl.trim().length > 0 && supabaseAnonKey.trim().length > 0);
}

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!supabaseInstance) {
    try {
      supabaseInstance = createClient(supabaseUrl!, supabaseAnonKey!, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
      });
    } catch (err) {
      console.error("Gagal menginisialisasi Supabase client:", err);
      return null;
    }
  }
  return supabaseInstance;
}

export const SUPABASE_SQL_SCHEMA = `-- SKRIP MIGRASI TABEL SUPABASE UNTUK APP CLEAR (SMA NEGERI 3 MALANG)
-- Jalankan skrip ini di SQL Editor Supabase Anda

-- 1. Tabel Users / Siswa & Guru
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'siswa', -- 'siswa' atau 'guru'
  nis TEXT,
  kelas TEXT DEFAULT 'XII-A',
  kelompok TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel Kegiatan / Activities
CREATE TABLE IF NOT EXISTS public.activities (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  type TEXT NOT NULL, -- 'Mandiri' atau 'Kelompok'
  kelas TEXT DEFAULT 'XII-A',
  kelompok TEXT DEFAULT '',
  created_by TEXT,
  description TEXT,
  members TEXT,
  documentation_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabel Validasi Rekan / Validations
CREATE TABLE IF NOT EXISTS public.validations (
  id TEXT PRIMARY KEY,
  activity_id TEXT NOT NULL,
  validator_name TEXT NOT NULL,
  validated_student TEXT NOT NULL,
  rating INTEGER DEFAULT 5,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabel Refleksi Diri / Reflections
CREATE TABLE IF NOT EXISTS public.reflections (
  id TEXT PRIMARY KEY,
  student_name TEXT NOT NULL,
  activity_id TEXT,
  q1 INTEGER DEFAULT 0,
  q2 INTEGER DEFAULT 0,
  q3 INTEGER DEFAULT 0,
  q4 INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Mengaktifkan RLS (Row Level Security) jika diperlukan
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.validations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reflections ENABLE ROW LEVEL SECURITY;

-- Kebijakan akses umum (public read & write untuk demo aplikasi)
CREATE POLICY "Public Read Access Users" ON public.users FOR SELECT USING (true);
CREATE POLICY "Public Insert Users" ON public.users FOR INSERT WITH CHECK (true);
CREATE POLICY "Public Update Users" ON public.users FOR UPDATE USING (true);

CREATE POLICY "Public Read Access Activities" ON public.activities FOR SELECT USING (true);
CREATE POLICY "Public Insert Activities" ON public.activities FOR INSERT WITH CHECK (true);

CREATE POLICY "Public Read Access Validations" ON public.validations FOR SELECT USING (true);
CREATE POLICY "Public Insert Validations" ON public.validations FOR INSERT WITH CHECK (true);

CREATE POLICY "Public Read Access Reflections" ON public.reflections FOR SELECT USING (true);
CREATE POLICY "Public Insert Reflections" ON public.reflections FOR INSERT WITH CHECK (true);
`;

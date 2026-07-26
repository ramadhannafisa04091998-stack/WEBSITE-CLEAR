import React, { useState, useEffect } from 'react';
import { Database, CheckCircle2, AlertCircle, Copy, Check, ExternalLink, ShieldCheck, Key, Server, RefreshCw, X } from 'lucide-react';
import { isSupabaseConfigured, SUPABASE_SQL_SCHEMA } from '../lib/supabase';

interface SupabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupabaseModal: React.FC<SupabaseModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [checking, setChecking] = useState(false);
  const [statusText, setStatusText] = useState('');

  const checkStatus = async () => {
    setChecking(true);
    const clientConfigured = isSupabaseConfigured();
    setConfigured(clientConfigured);

    try {
      const res = await fetch('/api/supabase/status');
      if (res.ok) {
        const data = await res.json();
        if (data.configured) {
          setConfigured(true);
          setStatusText(`Terhubung ke Supabase Cloud (${data.connected ? 'Aktif' : 'Memuat'})`);
        } else {
          setConfigured(clientConfigured);
          setStatusText(clientConfigured ? 'Terhubung via Frontend' : 'Mode Offline / Database Lokal (db.json)');
        }
      } else {
        setStatusText(clientConfigured ? 'Terhubung via Frontend' : 'Mode Offline / Database Lokal (db.json)');
      }
    } catch {
      setStatusText(clientConfigured ? 'Terhubung via Frontend' : 'Mode Offline / Database Lokal (db.json)');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      checkStatus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopySQL = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#1E3A8A] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/20 rounded-xl border border-emerald-400/30">
              <Database className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="font-extrabold text-base tracking-wide flex items-center gap-2">
                Integrasi Supabase & Security Auth
              </h3>
              <p className="text-[11px] text-blue-200 font-medium">
                Manajemen Database Cloud & Login Siswa Terenkripsi
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-700">

          {/* Status Badge */}
          <div className={`p-4 rounded-xl border flex items-center justify-between ${
            configured 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}>
            <div className="flex items-center gap-3">
              {configured ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-6 h-6 text-amber-600 shrink-0" />
              )}
              <div>
                <span className="font-extrabold text-sm uppercase block">
                  {configured ? 'Status: Terhubung ke Supabase Cloud' : 'Status: Siap Diintegrasikan'}
                </span>
                <span className="text-xs opacity-90">
                  {statusText || (configured ? 'Koneksi Supabase aktif untuk login & data siswa.' : 'Menggunakan fallback database JSON lokal. Masukkan URL & Key Supabase untuk aktif sepenuhnya.')}
                </span>
              </div>
            </div>

            <button
              onClick={checkStatus}
              disabled={checking}
              className="p-2 bg-white/80 hover:bg-white rounded-lg border border-slate-200 font-bold text-[10px] text-slate-700 flex items-center gap-1 cursor-pointer transition-all shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin text-blue-600' : ''}`} />
              Cek Ulang
            </button>
          </div>

          {/* Security Features Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between">
              <div className="flex items-center gap-2 mb-1">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span className="font-bold text-slate-800">Login Siswa Aman</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Otentikasi NIS & Kata Sandi terenkripsi dengan token JWT/Supabase Auth session.
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between">
              <div className="flex items-center gap-2 mb-1">
                <Database className="w-4 h-4 text-emerald-600" />
                <span className="font-bold text-slate-800">Tabel Terstruktur</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Skema PostgreSQL untuk `users`, `activities`, `validations`, dan `reflections`.
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between">
              <div className="flex items-center gap-2 mb-1">
                <Key className="w-4 h-4 text-amber-600" />
                <span className="font-bold text-slate-800">RLS Security</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Row Level Security mencegah siswa mengakses data kelas lain secara tidak sah.
              </p>
            </div>
          </div>

          {/* Instructions to Connect */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-sm text-[#1E3A8A] uppercase tracking-wider flex items-center gap-1.5">
              <Server className="w-4 h-4 text-[#1E3A8A]" /> Langkah Menghubungkan Supabase:
            </h4>

            <ol className="list-decimal pl-5 space-y-2 text-slate-600 font-medium">
              <li>
                Buka <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-blue-600 font-bold hover:underline inline-flex items-center gap-0.5">Supabase Dashboard <ExternalLink className="w-3 h-3" /></a> lalu buat proyek baru.
              </li>
              <li>
                Salin <strong>Project URL</strong> dan <strong>anon/public Key</strong> dari menu <i>Project Settings &gt; API</i>.
              </li>
              <li>
                Masukkan variabel lingkungan berikut ke file <code className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 text-slate-800 font-mono">.env</code> / panel AI Studio Secrets:
                <pre className="mt-1.5 p-3 bg-slate-900 text-emerald-400 rounded-xl font-mono text-[11px] overflow-x-auto select-all">
                  VITE_SUPABASE_URL="https://xxx.supabase.co"{"\n"}
                  VITE_SUPABASE_ANON_KEY="eyJhbGci..."
                </pre>
              </li>
              <li>
                Buka <strong>SQL Editor</strong> di dashboard Supabase Anda, lalu salin dan jalankan skrip SQL di bawah ini.
              </li>
            </ol>
          </div>

          {/* SQL Migration Script Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">
                Skrip SQL DDL Supabase (Copy-Paste ke SQL Editor Supabase):
              </label>
              <button
                onClick={handleCopySQL}
                className="px-3 py-1 bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Tersalin!' : 'Salin Skrip SQL'}
              </button>
            </div>

            <div className="relative">
              <pre className="p-4 bg-slate-900 text-slate-200 rounded-xl font-mono text-[11px] max-h-48 overflow-y-auto leading-relaxed border border-slate-800">
                {SUPABASE_SQL_SCHEMA}
              </pre>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 font-semibold">
            SMA Negeri 3 Malang &bull; Modul Sistem CLEAR
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#1E3A8A] text-white font-bold text-xs rounded-xl hover:bg-[#1E3A8A]/90 transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
};

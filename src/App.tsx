import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  Users, 
  CheckCircle2, 
  FileText, 
  Home, 
  Plus, 
  Trash2, 
  LogOut, 
  RefreshCw, 
  Search, 
  Filter, 
  Download, 
  Printer, 
  Info, 
  AlertTriangle, 
  ChevronRight, 
  GraduationCap, 
  Check, 
  Eye, 
  BookOpen,
  ArrowRightLeft,
  Settings,
  Database,
  ShieldCheck,
  Award,
  RotateCcw,
  Upload
} from 'lucide-react';
import { SupabaseModal } from './components/SupabaseModal';
import { 
  User as UserType, 
  Activity as ActivityType, 
  Validation as ValidationType, 
  ReflectionAnswer, 
  ReflectionSubmission, 
  Recap,
  TeacherEvaluation
} from './types';

// Daftar Administrator Utama
const ADMIN_ROSTER = [
  { name: "ADMIN GROWIN", nis: "GROWINMENANG" }
];

// Daftar Guru Pembina
const TEACHER_ROSTER = [
  { name: "EVITA MUTMAINAH", nis: "EVITA123", subject: "Sosiologi" },
  { name: "WAHYU WIDIASTUTI", nis: "WAHYU123", subject: "Geografi" },
  { name: "LANTIP WICAKSANA", nis: "LANTIP123", subject: "BK" }
];

// Hardcoded student roster for Class XII-A to enable easy search and selection
const STUDENT_ROSTER = [
  { name: "ACYUTA LINTAR BIMA ADIWANGSA", nis: "21114" },
  { name: "AGILZA FEBRIANO PUTRA PRATAMA", nis: "21120" },
  { name: "AHMAD ADITYA ZULFIKAR", nis: "21121" },
  { name: "ANDINI SOFFIANA ALKUBARO", nis: "21141" },
  { name: "BIANKA AISHA LORA", nis: "21174" },
  { name: "CARISSA GONAYASA", nis: "21179" },
  { name: "DENIZ ARFAN SATYA RIZQI", nis: "21198" },
  { name: "DIVA ZAKKYA AZ-ZAHRA", nis: "21207" },
  { name: "DWI SATRIA ADINATA", nis: "21211" },
  { name: "FACHRY AHMAD RAMADHAN", nis: "21222" },
  { name: "FRANSISCA VALENTRIA PRASETYA", nis: "21246" },
  { name: "FRISTA ANGGUN USNA SAFROMI", nis: "21247" },
  { name: "JOSHUA HANS ARONGGEAR", nis: "21455" },
  { name: "LAZARUS AQIL IRDAHFY", nis: "21296" },
  { name: "MUHAMAD ASWIN EKA PAKSI", nis: "21324" },
  { name: "MUHAMMAD IMAM ANNAFARI YUSUF", nis: "21336" },
  { name: "MUHAMMAD YUSRIL MUSTHOFA", nis: "21344" },
  { name: "NAURA SAYIDATI KAMILAH", nis: "21361" },
  { name: "NOVIANTI SHINTA OLIVIA", nis: "21370" },
  { name: "PREVINA PUTRI IMANDA", nis: "21379" },
  { name: "PUTRA ARDANI", nis: "21380" },
  { name: "PUTRI BULAN MAHARANI", nis: "21381" },
  { name: "RAIHAN RADHITYA LASTHARI", nis: "21391" },
  { name: "RAMANDHIKA PUTRA DERIANSYAH", nis: "21396" },
  { name: "REGAN ALANA RAHIM", nis: "21399" },
  { name: "REHAN EGA MAULANA", nis: "21401" },
  { name: "RENDRA DWI MAHARDIKA", nis: "21402" },
  { name: "REZA ARDIANSYAH", nis: "21404" },
  { name: "SESILIA GOBAY", nis: "21456" },
  { name: "SILVA MARETA ARIANI", nis: "21413" },
  { name: "TALITHA TSABITAHLANO", nis: "21824" },
  { name: "VALESKA NIDYA QUANEISHA", nis: "21428" },
  { name: "WISNU DWI SATYAYUDHA", nis: "21434" }
];

const DEFAULT_SUBJECTS = [
  "Matematika",
  "Fisika",
  "Biologi",
  "Kimia",
  "Sosiologi",
  "Geografi",
  "Bahasa Indonesia",
  "Bahasa Inggris",
  "Sejarah",
  "Informatika",
  "BK"
];

export default function App() {
  // Navigation states: 'splash' | 'login' | 'workspace'
  const [appState, setAppState] = useState<'splash' | 'login' | 'workspace'>(() => {
    const savedToken = localStorage.getItem('token');
    return savedToken ? 'workspace' : 'splash';
  });

  // Current logged in user info
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));

  // Auth Inputs
  const [loginName, setLoginName] = useState('');
  const [loginNis, setLoginNis] = useState('');
  const [isGuruCheck, setIsGuruCheck] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [demoSearchQuery, setDemoSearchQuery] = useState('');

  // Toggle states for demo / quick access helpers to prevent unauth access by default
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);
  const [showQuickToggle, setShowQuickToggle] = useState(false);

  // Active workspace tab
  const [activeTab, setActiveTab] = useState<'home' | 'kegiatan' | 'validasi' | 'refleksi' | 'rekap'>('home');

  // Core data states
  const [activities, setActivities] = useState<ActivityType[]>([]);
  const [validations, setValidations] = useState<ValidationType[]>([]);
  const [reflections, setReflections] = useState<ReflectionSubmission[]>([]);
  const [recaps, setRecaps] = useState<Recap[]>([]);
  const [teacherEvaluations, setTeacherEvaluations] = useState<TeacherEvaluation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Admin Editing & Master Management States
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [isAdminSettingsModalOpen, setIsAdminSettingsModalOpen] = useState(false);
  const [isAdminResetModalOpen, setIsAdminResetModalOpen] = useState(false);
  const [editingValidation, setEditingValidation] = useState<ValidationType | null>(null);
  const [editingReflection, setEditingReflection] = useState<ReflectionSubmission | null>(null);
  const [editingTeacherEval, setEditingTeacherEval] = useState<TeacherEvaluation | null>(null);

  // System Text & Branding Settings
  const [systemSettings, setSystemSettings] = useState<{
    systemTitle: string;
    systemSubtitle: string;
    announcement: string;
    customSubjects: string[];
  }>({
    systemTitle: 'CLEAR',
    systemSubtitle: 'Collaborative Logbook for Evaluation and Anti-Labelling Reform',
    announcement: '',
    customSubjects: DEFAULT_SUBJECTS
  });

  // Form states for creating group activities
  const [isEditingActivity, setIsEditingActivity] = useState(false);
  const [activityForm, setActivityForm] = useState({
    name: '',
    subject: '',
    members: '',
    startDate: '',
    dueDate: '',
    status: 'Aktif' as 'Aktif' | 'Selesai' | 'Tertunda',
    contributionDesc: '',
    simulatedDocUrl: ''
  });

  // Peer Validations states (dynamic based on student's group classmates)
  const [peerEvaluations, setPeerEvaluations] = useState<Array<{
    studentName: string;
    contribution: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang' | 'Sangat Kurang' | '';
    responsibility: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang' | 'Sangat Kurang' | '';
    cooperation: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang' | 'Sangat Kurang' | '';
    notes: string;
  }>>([]);

  // Self Reflection answers state (linked directly to the 4 questions)
  const [reflectionAnswers, setReflectionAnswers] = useState<Record<string, 'Sangat Setuju' | 'Setuju' | 'Tidak Setuju' | 'Sangat Tidak Setuju' | ''>>({
    'q1': '',
    'q2': '',
    'q3': '',
    'q4': ''
  });

  // Guru filters
  const [guruSearchName, setGuruSearchName] = useState('');
  const [guruFilterKelompok, setGuruFilterKelompok] = useState('Semua');

  // Interactive Detailed view for Guru & Siswa Peer Inspector
  const [selectedStudentDetail, setSelectedStudentDetail] = useState<string | null>(null);
  const [expandedPeerName, setExpandedPeerName] = useState<string | null>(null);

  // Supabase modal state
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);

  // Documentation input mode selector ('file' or 'link')
  const [docInputType, setDocInputType] = useState<'file' | 'link'>('file');

  // Custom confirmation modal state (replaces window.confirm for iframe compatibility)
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    action: () => void;
  } | null>(null);

  // Subject selection states for dynamic per-subject groups & recaps
  const [selectedValidationSubject, setSelectedValidationSubject] = useState<string>('');
  const [selectedReflectionSubject, setSelectedReflectionSubject] = useState<string>('Matematika');
  const [isReflectionCustomSubject, setIsReflectionCustomSubject] = useState(false);
  const [customReflectionSubjectInput, setCustomReflectionSubjectInput] = useState('');
  const [guruReflectionSubjectFilter, setGuruReflectionSubjectFilter] = useState('Semua');

  const [selectedRecapSubjectFilter, setSelectedRecapSubjectFilter] = useState<string>('Semua');
  const [guruFilterSubject, setGuruFilterSubject] = useState<string>('Semua');
  const [isCustomSubjectMode, setIsCustomSubjectMode] = useState(false);
  const [customSubjectInput, setCustomSubjectInput] = useState('');

  // All selectable subjects (Defaults + Custom subjects added in activities/validations/evaluations/reflections)
  const availableSubjects = useMemo(() => {
    const subjectsSet = new Set<string>(DEFAULT_SUBJECTS);
    activities.forEach(a => { if (a.subject && a.subject.trim()) subjectsSet.add(a.subject.trim()); });
    validations.forEach(v => { if (v.subject && v.subject.trim()) subjectsSet.add(v.subject.trim()); });
    teacherEvaluations.forEach(t => { if (t.subject && t.subject.trim()) subjectsSet.add(t.subject.trim()); });
    reflections.forEach(r => { if (r.subject && r.subject.trim()) subjectsSet.add(r.subject.trim()); });
    return Array.from(subjectsSet);
  }, [activities, validations, teacherEvaluations, reflections]);

  // Only subjects that currently have active data registered in the system
  const activeUsedSubjects = useMemo(() => {
    const subjectsSet = new Set<string>();
    if (currentUser?.role === 'siswa') {
      const studentNameLower = currentUser.name.toLowerCase();
      activities.forEach(a => {
        if (a.subject && a.subject.trim() && a.members && a.members.toLowerCase().includes(studentNameLower)) {
          subjectsSet.add(a.subject.trim());
        }
      });
      validations.forEach(v => {
        if (v.subject && v.subject.trim() && (v.studentName?.toLowerCase() === studentNameLower || v.voterName?.toLowerCase() === studentNameLower)) {
          subjectsSet.add(v.subject.trim());
        }
      });
      teacherEvaluations.forEach(t => {
        if (t.subject && t.subject.trim() && t.studentName?.toLowerCase() === studentNameLower) {
          subjectsSet.add(t.subject.trim());
        }
      });
      reflections.forEach(r => {
        if (r.subject && r.subject.trim() && r.studentName?.toLowerCase() === studentNameLower) {
          subjectsSet.add(r.subject.trim());
        }
      });
    } else {
      activities.forEach(a => { if (a.subject && a.subject.trim()) subjectsSet.add(a.subject.trim()); });
      validations.forEach(v => { if (v.subject && v.subject.trim()) subjectsSet.add(v.subject.trim()); });
      teacherEvaluations.forEach(t => { if (t.subject && t.subject.trim()) subjectsSet.add(t.subject.trim()); });
      reflections.forEach(r => { if (r.subject && r.subject.trim()) subjectsSet.add(r.subject.trim()); });
    }
    return Array.from(subjectsSet);
  }, [activities, validations, teacherEvaluations, reflections, currentUser]);

  // Helper to determine locked teacher subject:
  // EVITA MUTMAINAH -> "Sosiologi"
  // WAHYU WIDIASTUTI -> "Geografi"
  // LANTIP WICAKSANA (Guru BK) & ADMIN GROWIN -> null (Semua Mapel Akses Terbuka)
  const lockedTeacherSubject = useMemo(() => {
    if (!currentUser || currentUser.role !== 'guru') return null;
    const nameUpper = currentUser.name.toUpperCase();
    if (nameUpper.includes('EVITA')) return 'Sosiologi';
    if (nameUpper.includes('WAHYU')) return 'Geografi';
    return null;
  }, [currentUser]);

  // Group activities visible in "Kegiatan Berkelompok":
  // For students: ONLY logbook entries that THEY created themselves (createdBy === currentUser.name).
  // For teachers: If locked to subject (Evita -> Sosiologi, Wahyu -> Geografi), filter to that subject. Guru BK (Lantip) & Admin see all.
  const myGroupActivities = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'guru' || currentUser.role === 'admin') {
      if (lockedTeacherSubject) {
        return activities.filter(act => 
          act.subject && act.subject.toLowerCase() === lockedTeacherSubject.toLowerCase()
        );
      }
      return activities;
    }
    return activities.filter(act => {
      if (act.createdBy) {
        return act.createdBy.toLowerCase() === currentUser.name.toLowerCase();
      }
      // Fallback for legacy items: check if first member matches current user
      if (act.members) {
        const firstMember = act.members.split(',')[0].trim().toLowerCase();
        return firstMember === currentUser.name.toLowerCase();
      }
      return false;
    });
  }, [activities, currentUser, lockedTeacherSubject]);

  // Validations visible for Teachers & Summary Cards:
  const displayedValidationsForGuru = useMemo(() => {
    if (lockedTeacherSubject) {
      return validations.filter(v => 
        v.subject && v.subject.trim().toLowerCase() === lockedTeacherSubject.trim().toLowerCase()
      );
    }
    if (selectedValidationSubject && selectedValidationSubject.trim()) {
      return validations.filter(v =>
        v.subject && v.subject.trim().toLowerCase().includes(selectedValidationSubject.trim().toLowerCase())
      );
    }
    return validations;
  }, [validations, lockedTeacherSubject, selectedValidationSubject]);

  // Reflections visible for Teachers & Summary Cards:
  const displayedReflectionsForGuru = useMemo(() => {
    if (lockedTeacherSubject) {
      return reflections.filter(r => 
        r.subject && r.subject.trim().toLowerCase() === lockedTeacherSubject.trim().toLowerCase()
      );
    }
    if (guruReflectionSubjectFilter && guruReflectionSubjectFilter !== 'Semua' && guruReflectionSubjectFilter.trim()) {
      return reflections.filter(r =>
        r.subject && r.subject.trim().toLowerCase().includes(guruReflectionSubjectFilter.trim().toLowerCase())
      );
    }
    return reflections;
  }, [reflections, lockedTeacherSubject, guruReflectionSubjectFilter]);

  // Autocomplete and Class Roster suggestions for inputting classmate names
  const [classmateSearchVal, setClassmateSearchVal] = useState('');
  const [showClassmateSuggestions, setShowClassmateSuggestions] = useState(false);
  const [memberSearchVal, setMemberSearchVal] = useState('');
  const [showMemberSuggestions, setShowMemberSuggestions] = useState(false);

  // Trigger temporary toasts
  const triggerToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Fetch current user details if token is present
  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
      fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => {
          if (res.ok) return res.json();
          throw new Error('Expired token');
        })
        .then(data => {
          setCurrentUser(data.user);
          setAppState('workspace');
        })
        .catch(() => {
          handleLogout();
        });
    } else {
      localStorage.removeItem('token');
      setCurrentUser(null);
    }
  }, [token]);

  // Helper to change session by performing a real login under the hood
  const handleSwitchSession = async (name: string, nis: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, nis })
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setCurrentUser(data.user);
        triggerToast(`Beralih ke peran ${data.user.name} (${data.user.role === 'guru' ? 'Guru/Admin' : 'Siswa ' + (data.user.kelompok || 'Belum Ditentukan')})`, 'success');
      } else {
        throw new Error(data.error);
      }
    } catch (e: any) {
      triggerToast('Gagal mengubah sesi demo: ' + e.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Helper to change student's current kelompok dynamically
  const handleUpdateKelompok = async (newKelompok: string) => {
    if (!token) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ kelompok: newKelompok })
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setCurrentUser(data.user);
        triggerToast(`Kelompok berhasil diubah menjadi "${newKelompok || 'Belum Ditentukan'}"!`, 'success');
        fetchAllData();
      } else {
        throw new Error(data.error);
      }
    } catch (e: any) {
      triggerToast('Gagal memutakhirkan kelompok: ' + e.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-fill reflection answers when student switches subject in Refleksi Diri tab
  useEffect(() => {
    if (activeTab === 'refleksi' && currentUser?.role === 'siswa') {
      const activeSubj = selectedReflectionSubject.trim();
      if (!activeSubj) return;

      const existing = reflections.find(r => 
        r.studentName.toLowerCase() === currentUser.name.toLowerCase() &&
        (r.subject || 'Matematika').toLowerCase() === activeSubj.toLowerCase()
      );

      if (existing && existing.answers) {
        const qMap: Record<string, string> = { 'q1': '', 'q2': '', 'q3': '', 'q4': '' };
        existing.answers.forEach(ans => {
          if (ans.questionId) {
            qMap[ans.questionId] = ans.answer || '';
          }
        });
        setReflectionAnswers(qMap as any);
      } else {
        setReflectionAnswers({ 'q1': '', 'q2': '', 'q3': '', 'q4': '' });
      }
    }
  }, [selectedReflectionSubject, reflections, activeTab, currentUser]);

  // Fetch core lists from backend API
  const fetchAllData = async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      // 1. Fetch Activities
      const actRes = await fetch('/api/activities', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (actRes.ok) {
        const data = await actRes.json();
        setActivities(Array.isArray(data) ? data : []);
      }

      // 2. Fetch Validations
      const valRes = await fetch('/api/validations', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (valRes.ok) {
        const data = await valRes.json();
        setValidations(Array.isArray(data) ? data : []);
      }

      // 3. Fetch Reflections
      const refRes = await fetch('/api/reflections', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (refRes.ok) {
        const data = await refRes.json();
        const refList = Array.isArray(data) ? data : (data ? [data] : []);
        setReflections(refList);

        if (currentUser?.role === 'siswa') {
          // If it is a student, prefill reflection answers for active subject if already submitted
          const studentRef = refList.find((r: any) => 
            (r.subject || 'Matematika').toLowerCase() === selectedReflectionSubject.toLowerCase()
          );

          if (studentRef && studentRef.answers) {
            const mappedAns: Record<string, any> = {};
            studentRef.answers.forEach((ans: any) => {
              mappedAns[ans.questionId] = ans.answer;
            });
            setReflectionAnswers({
              'q1': mappedAns['q1'] || '',
              'q2': mappedAns['q2'] || '',
              'q3': mappedAns['q3'] || '',
              'q4': mappedAns['q4'] || ''
            });
          } else {
            setReflectionAnswers({ 'q1': '', 'q2': '', 'q3': '', 'q4': '' });
          }
        }
      }

      // 4. Fetch Recaps
      const recapRes = await fetch('/api/recaps', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (recapRes.ok) {
        const data = await recapRes.json();
        setRecaps(Array.isArray(data) ? data : []);
      }

      // 5. Fetch Teacher Evaluations
      const evalRes = await fetch('/api/teacher-evaluations', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (evalRes.ok) {
        const data = await evalRes.json();
        setTeacherEvaluations(Array.isArray(data) ? data : []);
      }

      // 6. Fetch Settings
      const setRes = await fetch('/api/settings');
      if (setRes.ok) {
        const setData = await setRes.json();
        setSystemSettings(setData);
      }
    } catch (e) {
      console.error("Gagal sinkronisasi data", e);
    } finally {
      setIsLoading(false);
    }
  };

  // Save Admin System Settings
  const handleSaveSettings = async (updated: typeof systemSettings) => {
    if (!token) return;
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updated)
      });
      if (!res.ok) throw new Error('Gagal menyimpan pengaturan sistem');
      const data = await res.json();
      setSystemSettings(data);
      triggerToast('Pengaturan sistem & teks berhasil diperbarui!', 'success');
      setIsAdminSettingsModalOpen(false);
    } catch (err: any) {
      triggerToast(err.message, 'error');
    }
  };

  // Mass Admin Reset Data
  const handleAdminReset = async (target: string) => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ target })
      });
      if (!res.ok) throw new Error('Gagal me-reset data');
      const data = await res.json();
      triggerToast(data.message, 'success');
      setIsAdminResetModalOpen(false);
      fetchAllData();
    } catch (err: any) {
      triggerToast(err.message, 'error');
    }
  };

  // Delete Validation
  const handleDeleteValidation = (valId: string, valName: string) => {
    if (!token) return;
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Entry Validasi',
      message: `Apakah Anda yakin ingin menghapus data validasi untuk ${valName}?`,
      action: async () => {
        try {
          const res = await fetch(`/api/validations/${valId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (!res.ok) throw new Error('Gagal menghapus validasi');
          triggerToast('Data validasi berhasil dihapus', 'success');
          fetchAllData();
        } catch (e: any) {
          triggerToast(e.message, 'error');
        }
      }
    });
  };

  // Save Edit Validation
  const handleSaveEditValidation = async () => {
    if (!editingValidation || !token) return;
    try {
      const res = await fetch(`/api/validations/${editingValidation.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editingValidation)
      });
      if (!res.ok) throw new Error('Gagal memperbarui validasi');
      triggerToast('Validasi berhasil diperbarui!', 'success');
      setEditingValidation(null);
      fetchAllData();
    } catch (e: any) {
      triggerToast(e.message, 'error');
    }
  };

  // Save Edit Reflection
  const handleSaveEditReflection = async () => {
    if (!editingReflection || !token) return;
    try {
      const res = await fetch(`/api/reflections/${editingReflection.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editingReflection)
      });
      if (!res.ok) throw new Error('Gagal memperbarui refleksi');
      triggerToast('Refleksi berhasil diperbarui!', 'success');
      setEditingReflection(null);
      fetchAllData();
    } catch (e: any) {
      triggerToast(e.message, 'error');
    }
  };

  // Save or update teacher evaluation / grade for a student
  const handleSaveTeacherEvaluation = async (studentName: string, subject: string, grade: number, notes: string) => {
    if (!token) return;
    if (!studentName || !subject || grade === undefined || grade === null) {
      triggerToast('Mohon lengkapi nama siswa, mata pelajaran, dan nilai!', 'error');
      return;
    }

    try {
      const res = await fetch('/api/teacher-evaluations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ studentName, subject, grade, notes })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Gagal menyimpan penilaian guru');
      }

      triggerToast(`Berhasil menyimpan nilai (${grade}) untuk ${studentName} [${subject}]`, 'success');
      fetchAllData();
    } catch (e: any) {
      triggerToast(e.message, 'error');
    }
  };

  // Delete teacher evaluation
  const handleDeleteTeacherEvaluation = (id: string, name: string) => {
    setConfirmModal({
      title: 'Hapus Penilaian Guru',
      message: `Apakah Anda yakin ingin menghapus data penilaian guru untuk ${name}?`,
      action: async () => {
        if (!token) return;
        try {
          const res = await fetch(`/api/teacher-evaluations/${id}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          if (!res.ok) throw new Error('Gagal menghapus penilaian guru');
          triggerToast('Penilaian guru berhasil dihapus!', 'success');
          fetchAllData();
        } catch (e: any) {
          triggerToast(e.message, 'error');
        }
      }
    });
  };

  useEffect(() => {
    if (appState === 'workspace' && currentUser) {
      fetchAllData();
    }
  }, [appState, token, currentUser?.id]);

  // Auto-configure subject filter states for teachers based on assigned permissions
  useEffect(() => {
    if (currentUser && currentUser.role === 'guru') {
      const nameUpper = currentUser.name.toUpperCase();
      if (nameUpper.includes('EVITA')) {
        setGuruFilterSubject('Sosiologi');
        setGuruReflectionSubjectFilter('Sosiologi');
        setSelectedValidationSubject('Sosiologi');
        setSelectedReflectionSubject('Sosiologi');
        setActivityForm(prev => ({ ...prev, subject: 'Sosiologi' }));
      } else if (nameUpper.includes('WAHYU')) {
        setGuruFilterSubject('Geografi');
        setGuruReflectionSubjectFilter('Geografi');
        setSelectedValidationSubject('Geografi');
        setSelectedReflectionSubject('Geografi');
        setActivityForm(prev => ({ ...prev, subject: 'Geografi' }));
      } else if (nameUpper.includes('LANTIP')) {
        // LANTIP (Guru BK) - unrestricted access
        setGuruFilterSubject('Semua');
        setGuruReflectionSubjectFilter('Semua');
        setSelectedValidationSubject('Sosiologi');
      }
    }
  }, [currentUser]);

  // When a student logs in or changes selectedValidationSubject/data updates, load group mates for that subject
  useEffect(() => {
    if (currentUser && currentUser.role === 'siswa') {
      const activeSubj = selectedValidationSubject ? selectedValidationSubject.trim() : '';

      // If no subject is typed/selected yet, clear peerEvaluations
      if (!activeSubj) {
        setPeerEvaluations([]);
        return;
      }

      // 1. Find if student is in a group activity for the selected subject
      const subjectActivity = activities.find(act =>
        act.subject && act.subject.trim().toLowerCase() === activeSubj.toLowerCase() &&
        act.members && act.members.toLowerCase().includes(currentUser.name.toLowerCase())
      );

      // 2. Find any saved validations for this subject by this student (excluding self)
      const savedSubjectValidations = validations.filter(v =>
        v.voterName && v.voterName.toLowerCase() === currentUser.name.toLowerCase() &&
        v.subject && v.subject.trim().toLowerCase() === activeSubj.toLowerCase() &&
        v.studentName && v.studentName.toLowerCase() !== currentUser.name.toLowerCase()
      );

      if (subjectActivity && subjectActivity.members) {
        const memberNames = subjectActivity.members
          .split(',')
          .map(m => m.trim())
          .filter(m => m && m.toLowerCase() !== currentUser.name.toLowerCase());

        const initialPeerEvals = memberNames.map(m => {
          const existing = savedSubjectValidations.find(v => v.studentName.toLowerCase() === m.toLowerCase());
          return {
            studentName: m,
            contribution: existing ? existing.contribution : '' as any,
            responsibility: existing ? existing.responsibility : '' as any,
            cooperation: existing ? existing.cooperation : '' as any,
            notes: existing ? existing.notes : ''
          };
        });
        setPeerEvaluations(initialPeerEvals);
      } else if (savedSubjectValidations.length > 0) {
        const initialPeerEvals = savedSubjectValidations
          .filter(v => v.studentName && v.studentName.toLowerCase() !== currentUser.name.toLowerCase())
          .map(v => ({
            studentName: v.studentName,
            contribution: v.contribution || '' as any,
            responsibility: v.responsibility || '' as any,
            cooperation: v.cooperation || '' as any,
            notes: v.notes || ''
          }));
        setPeerEvaluations(initialPeerEvals);
      } else {
        // If no activity or validation exists for this exact typed subject, list is empty
        setPeerEvaluations([]);
      }

      // Also set default values for activityForm if editing for the first time
      setActivityForm(prev => ({
        ...prev,
        name: currentUser.kelompok || '',
        subject: selectedValidationSubject,
        members: currentUser.name
      }));
    }
  }, [currentUser, validations.length, activities.length, selectedValidationSubject]);

  // Handle Login with Name & NIS
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const nameToLogin = loginName.trim();
    const nisToLogin = loginNis.trim();

    if (!nameToLogin || !nisToLogin) {
      setAuthError('Nama Lengkap dan NIS wajib diisi.');
      return;
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: nameToLogin, nis: nisToLogin })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Nama lengkap atau NIS tidak ditemukan.');
      }

      setToken(data.token);
      setCurrentUser(data.user);
      setAppState('workspace');
      triggerToast(`Selamat datang kembali, ${data.user.name}!`, 'success');
      
      // Clean inputs
      setLoginName('');
      setLoginNis('');
    } catch (err: any) {
      setAuthError(err.message || 'Nama lengkap atau NIS tidak ditemukan.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setCurrentUser(null);
    setAppState('splash');
    setActiveTab('home');
    setPeerEvaluations([]);
    setReflectionAnswers({ 'q1': '', 'q2': '', 'q3': '', 'q4': '' });
  };

  // Activity logbook submit
  const handleSaveActivity = async () => {
    if (!token) return;
    if (!activityForm.name || !activityForm.subject || !activityForm.startDate || !activityForm.dueDate) {
      triggerToast('Mohon lengkapi semua kolom wajib!', 'error');
      return;
    }

    const docUrl = activityForm.simulatedDocUrl ? activityForm.simulatedDocUrl.trim() : '';
    if (!docUrl) {
      triggerToast('Mohon lampirkan Bukti Dokumentasi! Pilih unggah file dari device HP/Laptop atau masukkan link tautan valid.', 'error');
      return;
    }

    if (docInputType === 'link' && !docUrl.startsWith('http://') && !docUrl.startsWith('https://') && !docUrl.startsWith('data:')) {
      triggerToast('Format tautan link tidak valid! Harap awali dengan http:// atau https:// (contoh: https://drive.google.com/...)', 'error');
      return;
    }

    try {
      const uppercaseActivityForm = {
        ...activityForm,
        name: activityForm.name ? activityForm.name.toUpperCase() : '',
        subject: activityForm.subject ? activityForm.subject.toUpperCase() : '',
        members: activityForm.members ? activityForm.members.toUpperCase() : '',
        contributionDesc: activityForm.contributionDesc ? activityForm.contributionDesc.toUpperCase() : ''
      };

      const url = editingActivityId ? `/api/activities/${editingActivityId}` : '/api/activities';
      const method = editingActivityId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(uppercaseActivityForm)
      });

      if (!res.ok) throw new Error('Gagal menyimpan kegiatan berkelompok');
      
      triggerToast('Logbook kegiatan kelompok berhasil disimpan!', 'success');
      setActivityForm({
        name: currentUser?.kelompok || '',
        subject: '',
        members: currentUser?.name || '',
        startDate: '',
        dueDate: '',
        status: 'Aktif',
        contributionDesc: '',
        simulatedDocUrl: ''
      });
      setEditingActivityId(null);
      setIsEditingActivity(false);
      fetchAllData();
    } catch (e: any) {
      triggerToast(e.message, 'error');
    }
  };

  // Reset all activities / groups
  const handleResetActivities = () => {
    if (!token) return;
    setConfirmModal({
      isOpen: true,
      title: "Reset Seluruh Data Kelompok",
      message: "Apakah Anda yakin ingin mereset/menghapus SELURUH data kelompok? Langkah ini akan mengosongkan daftar kelompok agar Anda dapat menambahkan kembali dari awal.",
      action: async () => {
        try {
          const res = await fetch('/api/activities/reset', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });

          if (!res.ok) throw new Error('Gagal mereset data kelompok');

          triggerToast('Seluruh data kelompok berhasil di-reset!', 'success');
          setActivities([]);
          setIsEditingActivity(false);
          fetchAllData();
        } catch (e: any) {
          triggerToast(e.message, 'error');
        }
      }
    });
  };

  // Delete single activity / group
  const handleDeleteActivity = (id: string, name: string) => {
    if (!token) return;
    setConfirmModal({
      isOpen: true,
      title: "Hapus Kelompok",
      message: `Apakah Anda yakin ingin menghapus data kelompok "${name}"?`,
      action: async () => {
        try {
          const res = await fetch(`/api/activities/${id}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });

          if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Gagal menghapus kelompok');
          }

          triggerToast(`Kelompok "${name}" berhasil dihapus!`, 'success');
          fetchAllData();
        } catch (e: any) {
          triggerToast(e.message, 'error');
        }
      }
    });
  };

  // Peer validations save
  const handleSaveValidations = async () => {
    if (!token) return;

    // Validate that at least one rating has been selected
    const unfilled = peerEvaluations.filter(p => !p.contribution || !p.responsibility || !p.cooperation);
    if (unfilled.length > 0) {
      triggerToast('Harap lengkapi semua indikator (Kontribusi, Tanggung Jawab, Kerja Sama) untuk rekan Anda!', 'error');
      return;
    }

    try {
      // Save all peer evaluations sequentially
      for (const peer of peerEvaluations) {
        await fetch('/api/validations', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            studentName: peer.studentName ? peer.studentName.toUpperCase() : '',
            subject: selectedValidationSubject ? selectedValidationSubject.toUpperCase() : '',
            contribution: peer.contribution,
            responsibility: peer.responsibility,
            cooperation: peer.cooperation,
            notes: peer.notes ? peer.notes.toUpperCase() : ''
          })
        });
      }

      triggerToast(`Validasi teman kelompok untuk mapel "${selectedValidationSubject}" berhasil disimpan!`, 'success');
      // Reset input fields in the table
      setPeerEvaluations(prev => prev.map(p => ({
        studentName: p.studentName,
        contribution: '' as any,
        responsibility: '' as any,
        cooperation: '' as any,
        notes: ''
      })));
      fetchAllData();
    } catch (e: any) {
      triggerToast(e.message, 'error');
    }
  };

  // Add individual custom validation row
  const handleAddCustomValidation = (selectedClassmateName: string) => {
    if (currentUser?.name && selectedClassmateName.toLowerCase() === currentUser.name.toLowerCase()) {
      triggerToast('Anda tidak dapat menilai diri sendiri di Validasi Personal!', 'error');
      return;
    }
    if (peerEvaluations.some(p => p.studentName.toLowerCase() === selectedClassmateName.toLowerCase())) {
      triggerToast('Siswa ini sudah ada dalam tabel evaluasi!', 'error');
      return;
    }
    setPeerEvaluations([
      ...peerEvaluations,
      { studentName: selectedClassmateName, contribution: '', responsibility: '', cooperation: '', notes: '' }
    ]);
    triggerToast(`Berhasil menambahkan ${selectedClassmateName}`, 'success');
  };

  // Self Reflection save
  const handleSaveReflection = async () => {
    if (!token) return;

    const subjToSave = selectedReflectionSubject.trim();
    if (!subjToSave) {
      triggerToast('Mohon ketikkan mata pelajaran / kelompok terlebih dahulu!', 'error');
      return;
    }

    const unanswered = !reflectionAnswers.q1 || !reflectionAnswers.q2 || !reflectionAnswers.q3 || !reflectionAnswers.q4.trim();
    if (unanswered) {
      triggerToast('Mohon isi semua pilihan jawaban dan deskripsi pertanyaan refleksi!', 'error');
      return;
    }

    try {
      const scoreMap = {
        'Sangat Setuju': 90,
        'Setuju': 70,
        'Tidak Setuju': 50,
        'Sangat Tidak Setuju': 30,
        '': 0
      };

      const questionsText = {
        'q1': "Apakah saya sudah memberikan upaya maksimal dalam tugas ini, atau saya hanya mengandalkan hasil kerja teman kelompok?",
        'q2': "Apakah saya merasa bebas berpendapat tanpa takut dianggap 'tidak tahu apa-apa' atau diberikan julukan negatif oleh orang lain?",
        'q3': "Apakah saya merasa peran dan kehadiran saya dianggap penting oleh anggota kelompok yang lain?",
        'q4': "Adakah situasi di kelompok minggu ini yang membuatmu merasa tidak nyaman atau enggan untuk bekerja sama?"
      };

      const answersPayload = Object.keys(reflectionAnswers).map(qid => ({
        questionId: qid,
        questionText: questionsText[qid as keyof typeof questionsText],
        answer: reflectionAnswers[qid] ? reflectionAnswers[qid].toUpperCase() : '',
        score: (scoreMap as any)[reflectionAnswers[qid]] || 0
      }));

      const res = await fetch('/api/reflections', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          answers: answersPayload,
          subject: subjToSave.toUpperCase()
        })
      });

      if (!res.ok) throw new Error('Gagal menyimpan refleksi diri');

      triggerToast(`Refleksi Diri untuk [${subjToSave}] berhasil disimpan!`, 'success');
      fetchAllData();
    } catch (e: any) {
      triggerToast(e.message, 'error');
    }
  };

  const handleDeleteReflection = (id: string, subjectName: string) => {
    if (!token) return;
    setConfirmModal({
      isOpen: true,
      title: "Hapus Refleksi Diri",
      message: `Apakah Anda yakin ingin menghapus refleksi diri untuk mata pelajaran "${subjectName}"?`,
      action: async () => {
        try {
          const res = await fetch(`/api/reflections/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
          });
          if (!res.ok) throw new Error('Gagal menghapus refleksi');

          triggerToast(`Refleksi Diri [${subjectName}] berhasil dihapus`, 'success');
          fetchAllData();
        } catch (e: any) {
          triggerToast(e.message, 'error');
        }
      }
    });
  };

  // Filter student recaps based on Guru's search criteria and subject access permissions
  const filteredRecaps = recaps.filter(row => {
    const matchesName = row.studentName.toLowerCase().includes(guruSearchName.toLowerCase());
    const matchesGroup = guruFilterKelompok === 'Semua' || row.kelompok === guruFilterKelompok;

    const activeSubjFilter = lockedTeacherSubject || (guruFilterSubject !== 'Semua' ? guruFilterSubject : null);
    
    let matchesSubject = true;
    if (activeSubjFilter && activeSubjFilter.trim()) {
      const targetSubj = activeSubjFilter.trim().toLowerCase();
      
      const hasValSubj = validations.some(v => 
        v.studentName.toLowerCase() === row.studentName.toLowerCase() && 
        (v.subject || '').toLowerCase().includes(targetSubj)
      );
      const hasRefSubj = reflections.some(r => 
        r.studentName.toLowerCase() === row.studentName.toLowerCase() && 
        (r.subject || '').toLowerCase().includes(targetSubj)
      );
      const hasEvalSubj = teacherEvaluations.some(e => 
        e.studentName.toLowerCase() === row.studentName.toLowerCase() && 
        (e.subject || '').toLowerCase().includes(targetSubj)
      );
      const hasGroupSubj = activities.some(a => 
        a.members && a.members.toLowerCase().includes(row.studentName.toLowerCase()) && 
        (a.subject || '').toLowerCase().includes(targetSubj)
      );

      matchesSubject = hasValSubj || hasRefSubj || hasEvalSubj || hasGroupSubj;
    }

    return matchesName && matchesGroup && matchesSubject;
  });

  // Export recap as clean Excel (.xlsx) file
  const handleExportExcel = () => {
    if (filteredRecaps.length === 0) {
      triggerToast('Tidak ada data rekapitulasi untuk diekspor!', 'error');
      return;
    }

    const exportData = filteredRecaps.map((row, idx) => {
      let problemStatus = 'Kolaboratif';
      if (row.validationScore > 0 && row.reflectionScore > 0) {
        if (row.validationScore < 55 && row.reflectionScore >= 70) {
          problemStatus = 'Terindikasi Labelling Negatif';
        } else if (row.validationScore < 55) {
          problemStatus = 'Terindikasi Kurang Aktif';
        }
      } else if (row.validationScore > 0 && row.validationScore < 55) {
        problemStatus = 'Terindikasi Kurang Aktif';
      } else if (row.finalStatus === 'Belum Lengkap' || (row.validationScore === 0 && row.reflectionScore === 0)) {
        problemStatus = 'Data Belum Lengkap';
      }

      return {
        'No': idx + 1,
        'Nama Lengkap Siswa': row.studentName,
        'NIS': row.nis || '-',
        'Kelas': row.kelas || 'XII-A',
        'Kelompok': row.kelompok || '-',
        'Skor Validasi Personal (%)': row.validationScore,
        'Skor Refleksi Diri (%)': row.reflectionScore,
        'Tingkat Kontribusi': row.contributionLevel,
        'Status Isian': row.finalStatus,
        'Indikasi Masalah / Status CLEAR': problemStatus
      };
    });

    // Create SheetJS Worksheet
    const worksheet = XLSX.utils.json_to_sheet(exportData);

    // Set precise column widths for Excel
    worksheet['!cols'] = [
      { wch: 6 },   // No
      { wch: 32 },  // Nama
      { wch: 12 },  // NIS
      { wch: 10 },  // Kelas
      { wch: 18 },  // Kelompok
      { wch: 24 },  // Skor Validasi
      { wch: 22 },  // Skor Refleksi
      { wch: 18 },  // Tingkat Kontribusi
      { wch: 14 },  // Status Isian
      { wch: 30 }   // Indikasi Masalah
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Rekapitulasi CLEAR");

    const dateStr = new Date().toISOString().slice(0,10);
    XLSX.writeFile(workbook, `REKAP_CLEAR_KELAS_XII_A_${dateStr}.xlsx`);
    triggerToast('Berhasil mengunduh Laporan Rekapitulasi Excel (.xlsx) yang rapi!', 'success');
  };

  // Export recap as formal PDF Document
  const handleExportPDF = () => {
    if (filteredRecaps.length === 0) {
      triggerToast('Tidak ada data rekapitulasi untuk dicetak!', 'error');
      return;
    }

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    // Header Kop Surat
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(30, 58, 138); // #1E3A8A
    doc.text('KEMENTERIAN PENDIDIKAN, KEBUDAYAAN, RISET, DAN TEKNOLOGI', 14, 15);
    doc.setFontSize(15);
    doc.text('SMA NEGERI 3 MALANG', 14, 22);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Jl. Sultan Agung No. 7, Malang, Jawa Timur | Sistem Informasi Monitoring CLEAR', 14, 27);

    // Line Divider
    doc.setDrawColor(30, 58, 138);
    doc.setLineWidth(0.8);
    doc.line(14, 30, 283, 30);

    // Document Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 58, 138);
    doc.text('LAPORAN REKAPITULASI EVALUASI KELOMPOK, REFLEKSI DIRI & ANTI-LABELING', 14, 38);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const currentDate = new Date().toLocaleDateString('id-ID', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    doc.text(`Kelas: XII-A  |  Tanggal Cetak: ${currentDate}  |  Pengampu: ${currentUser?.name || 'Wali Kelas'}`, 14, 43);

    // Table Data preparation
    const tableHeaders = [
      ['No', 'Nama Lengkap', 'NIS', 'Kelompok', 'Validasi (%)', 'Refleksi (%)', 'Kontribusi', 'Status', 'Indikasi Masalah']
    ];

    const tableRows = filteredRecaps.map((row, idx) => {
      let problemStatus = 'Kolaboratif';
      if (row.validationScore > 0 && row.reflectionScore > 0) {
        if (row.validationScore < 55 && row.reflectionScore >= 70) {
          problemStatus = 'Terindikasi Labelling Negatif';
        } else if (row.validationScore < 55) {
          problemStatus = 'Terindikasi Kurang Aktif';
        }
      } else if (row.validationScore > 0 && row.validationScore < 55) {
        problemStatus = 'Terindikasi Kurang Aktif';
      } else if (row.finalStatus === 'Belum Lengkap' || (row.validationScore === 0 && row.reflectionScore === 0)) {
        problemStatus = 'Data Belum Lengkap';
      }

      return [
        idx + 1,
        row.studentName,
        row.nis || '-',
        row.kelompok || '-',
        row.validationScore > 0 ? `${row.validationScore}%` : '-',
        row.reflectionScore > 0 ? `${row.reflectionScore}%` : '-',
        row.contributionLevel,
        row.finalStatus,
        problemStatus
      ];
    });

    // AutoTable layout
    autoTable(doc, {
      startY: 48,
      head: tableHeaders,
      body: tableRows,
      theme: 'grid',
      headStyles: {
        fillColor: [30, 58, 138], // #1E3A8A
        textColor: 255,
        fontSize: 9,
        fontStyle: 'bold',
        halign: 'center'
      },
      bodyStyles: {
        fontSize: 8.5,
        textColor: 30
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10 },
        1: { cellWidth: 55, fontStyle: 'bold' },
        2: { halign: 'center', cellWidth: 22 },
        3: { halign: 'center', cellWidth: 25 },
        4: { halign: 'center', cellWidth: 22 },
        5: { halign: 'center', cellWidth: 22 },
        6: { halign: 'center', cellWidth: 25 },
        7: { halign: 'center', cellWidth: 25 },
        8: { halign: 'center', cellWidth: 50 }
      },
      didParseCell: function(data) {
        if (data.section === 'body' && data.column.index === 8) {
          const val = String(data.cell.raw);
          if (val === 'Terindikasi Labelling Negatif') {
            data.cell.styles.fillColor = [254, 226, 226]; // light red
            data.cell.styles.textColor = [153, 27, 27];   // dark red
            data.cell.styles.fontStyle = 'bold';
          } else if (val === 'Kolaboratif') {
            data.cell.styles.fillColor = [209, 250, 229]; // light green
            data.cell.styles.textColor = [6, 95, 70];
          }
        }
      }
    });

    // Signatures area
    const finalY = (doc as any).lastAutoTable?.finalY || 150;
    const pageHeight = doc.internal.pageSize.height;

    let sigY = finalY + 12;
    if (sigY + 35 > pageHeight) {
      doc.addPage();
      sigY = 20;
    }

    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    doc.text('Malang, ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), 210, sigY);
    doc.text('Mengetahui / Menyetujui,', 210, sigY + 5);
    doc.text('Guru Pengampu / Wali Kelas', 210, sigY + 10);

    doc.setFont('helvetica', 'bold');
    doc.text(currentUser?.name || 'EVITA MUTMAINAH, S.Pd', 210, sigY + 30);
    doc.setFont('helvetica', 'normal');
    doc.text('NIP. 19850312 201001 2 018', 210, sigY + 35);

    // Save PDF file
    const dateStr = new Date().toISOString().slice(0,10);
    doc.save(`LAPORAN_REKAP_CLEAR_KELAS_XII_A_${dateStr}.pdf`);
    triggerToast('Laporan PDF resmi berhasil diunduh!', 'success');
  };

  // Print PDF View
  const handlePrintPDF = () => {
    window.print();
  };

  // Score description mapping helper
  const getScoreRangeLabel = (val: 'Sangat Setuju' | 'Setuju' | 'Tidak Setuju' | 'Sangat Tidak Setuju' | '') => {
    switch (val) {
      case 'Sangat Setuju': return { range: 'Skor: 81–100', bg: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
      case 'Setuju': return { range: 'Skor: 61–80', bg: 'bg-blue-50 text-blue-800 border-blue-200' };
      case 'Tidak Setuju': return { range: 'Skor: 41–60', bg: 'bg-amber-50 text-amber-800 border-amber-200' };
      case 'Sangat Tidak Setuju': return { range: 'Skor: 20–40', bg: 'bg-rose-50 text-rose-800 border-rose-200' };
      default: return { range: '-', bg: 'bg-slate-50 text-slate-400 border-slate-200' };
    }
  };

  // Demo user helper list search
  const filteredDemoStudents = STUDENT_ROSTER.filter(
    s => s.name.toLowerCase().includes(demoSearchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans antialiased">
      
      {/* Toast Alert Banner */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-xl border shadow-xl flex items-center gap-3 animate-bounce ${
          toast.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
        }`}>
          {toast.type === 'success' ? <Check className="w-5 h-5 text-emerald-600 border rounded-full p-0.5 bg-white" /> : <AlertTriangle className="w-5 h-5 text-rose-600" />}
          <span className="text-xs font-semibold">{toast.message}</span>
        </div>
      )}

      {/* STATE 1: TAMPILAN AWAL / SPLASH SCREEN */}
      {appState === 'splash' && (
        <div className="flex-1 flex flex-col items-center justify-center bg-white px-4 py-12" id="tampilan-awal">
          <div className="text-center space-y-8 max-w-2xl w-full">
            
            {/* Academic Corporate Styled Logo */}
            <div className="flex justify-center">
              <div className="relative w-28 h-28 bg-[#1E3A8A] rounded-2xl shadow-xl flex items-center justify-center border-4 border-slate-100 transform transition hover:scale-105 duration-300">
                <GraduationCap className="w-16 h-16 text-white" />
              </div>
            </div>

            {/* Application Branding */}
            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl font-black text-[#1E3A8A] tracking-tight font-sans uppercase">
                CLEAR
              </h1>
              <p className="text-slate-600 text-xs sm:text-sm tracking-wider font-mono max-w-md mx-auto leading-relaxed">
                Collaborative Logbook for Evaluation and Anti-Labelling Reform
              </p>
              <div className="w-16 h-1 bg-[#1E3A8A] mx-auto rounded-full"></div>

            </div>

            {/* Navigation Button */}
            <div className="max-w-xs mx-auto">
              <button
                onClick={() => setAppState('login')}
                className="w-full py-3.5 px-6 bg-[#1E3A8A] hover:bg-[#1e40af] text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 hover:gap-3 cursor-pointer text-sm uppercase tracking-wider"
              >
                Masuk
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STATE 2: LOGIN SCREEN */}
      {appState === 'login' && (
        <div className="flex-1 flex flex-col md:flex-row bg-slate-50 min-h-screen" id="tampilan-login">
          
          {/* Left panel: Info */}
          <div className="hidden md:flex md:w-5/12 bg-[#1E3A8A] text-white flex-col justify-between p-12 relative overflow-hidden">
            <div className="absolute -right-16 -top-16 w-64 h-64 bg-blue-700/20 rounded-full blur-3xl"></div>
            <div className="absolute -left-16 -bottom-16 w-64 h-64 bg-blue-900/30 rounded-full blur-3xl"></div>

            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-8 h-8 text-[#DBEAFE]" />
              <span className="font-extrabold text-base tracking-wider">SMA NEGERI 3 MALANG</span>
            </div>

            <div className="space-y-4 relative z-10">
              <h2 className="text-3xl font-black leading-tight">CLEAR</h2>
              <p className="text-xs text-blue-200 leading-relaxed font-mono">
                Collaborative Logbook for Evaluation and Anti-Labelling Reform
              </p>

            </div>

            <div className="text-[10px] text-blue-300 font-medium">
              Sistem Informasi CLEAR v2.5 &copy; {new Date().getFullYear()}
            </div>
          </div>

          {/* Right panel: Login form */}
          <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 md:py-8 bg-white relative">
            <div className="max-w-md w-full space-y-6">
              <div>
                <h2 className="text-2xl font-black text-[#1E3A8A] tracking-tight">Portal Masuk Akademik</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Pilih dari daftar nama demo di bawah, atau <strong>ketik nama lengkap bebas Anda sendiri &amp; NIS baru</strong>. Sistem akan otomatis mendaftarkan akun baru untuk Anda!
                </p>
              </div>

              {authError && (
                <div className="p-3.5 bg-rose-50 text-rose-800 border border-rose-100 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Nama Lengkap</label>
                  <input 
                    type="text" 
                    value={loginName} 
                    onChange={(e) => setLoginName(e.target.value)}
                    placeholder="Masukkan nama Anda (bebas/baru atau dari daftar)"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A] text-xs font-semibold transition-all text-slate-800 uppercase"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">NIS / Kode Akses</label>
                  <input 
                    type="password" 
                    value={loginNis} 
                    onChange={(e) => setLoginNis(e.target.value)}
                    placeholder="Masukkan NIS Anda (bebas/baru atau dari daftar)"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A] text-xs font-semibold transition-all text-slate-800"
                    required
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 px-6 bg-[#1E3A8A] hover:bg-[#1e40af] text-white font-bold rounded-xl shadow-md transition-all uppercase tracking-wider text-xs cursor-pointer"
                  >
                    Masuk
                  </button>
                </div>
              </form>







              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setAppState('splash')}
                  className="text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-wider"
                >
                  Kembali ke Beranda
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STATE 3: WORKSPACE DASHBOARD */}
      {appState === 'workspace' && currentUser && (
        <div className="flex-grow flex flex-col md:flex-row min-h-screen bg-slate-50">
          
          {/* LEFT SIDEBAR (Academic Minimalist Layout) */}
          <aside className="w-full md:w-64 bg-white border-r border-slate-200 flex flex-col p-5 shrink-0 space-y-6">
            
            {/* Header branding */}
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <div className="w-10 h-10 bg-[#1E3A8A] text-white rounded-xl flex items-center justify-center shadow-md">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="text-left leading-none min-w-0 flex-1">
                <span className="text-base font-black text-[#1E3A8A] tracking-wider font-sans block">CLEAR</span>
                <span className="text-[9px] text-slate-400 font-semibold leading-tight mt-0.5 block">Collaborative Logbook for Evaluation and Anti-Labelling Reform</span>
              </div>
            </div>

            {/* Navigation options */}
            <nav className="flex-1 flex flex-col gap-1.5">
              <button
                onClick={() => setActiveTab('home')}
                className={`w-full text-left py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2.5 border transition-all cursor-pointer ${
                  activeTab === 'home'
                    ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-md'
                    : 'text-slate-600 border-transparent hover:bg-slate-50 hover:text-[#1E3A8A]'
                }`}
              >
                <Home className="w-4 h-4 shrink-0" />
                Home Dashboard
              </button>

              <button
                onClick={() => setActiveTab('kegiatan')}
                className={`w-full text-left py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2.5 border transition-all cursor-pointer ${
                  activeTab === 'kegiatan'
                    ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-md'
                    : 'text-slate-600 border-transparent hover:bg-slate-50 hover:text-[#1E3A8A]'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                Kegiatan Berkelompok
              </button>

              <button
                onClick={() => setActiveTab('validasi')}
                className={`w-full text-left py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2.5 border transition-all cursor-pointer ${
                  activeTab === 'validasi'
                    ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-md'
                    : 'text-slate-600 border-transparent hover:bg-slate-50 hover:text-[#1E3A8A]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Validasi Personal
              </button>

              <button
                onClick={() => setActiveTab('refleksi')}
                className={`w-full text-left py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2.5 border transition-all cursor-pointer ${
                  activeTab === 'refleksi'
                    ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-md'
                    : 'text-slate-600 border-transparent hover:bg-slate-50 hover:text-[#1E3A8A]'
                }`}
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                Refleksi Diri
              </button>

              <button
                onClick={() => setActiveTab('rekap')}
                className={`w-full text-left py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2.5 border transition-all cursor-pointer ${
                  activeTab === 'rekap'
                    ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-md'
                    : 'text-slate-600 border-transparent hover:bg-slate-50 hover:text-[#1E3A8A]'
                }`}
              >
                <FileText className="w-4 h-4 shrink-0" />
                {currentUser.role === 'guru' || currentUser.role === 'admin' ? 'Rekapitulasi Kelas' : 'Rekap Personal'}
              </button>
            </nav>

            {/* Bottom active user banner / Logout */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col gap-2.5 text-left">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#DBEAFE] text-[#1E3A8A] flex items-center justify-center font-extrabold text-sm uppercase shrink-0">
                  {currentUser.name.charAt(0)}
                </div>
                <div className="leading-tight min-w-0 flex-grow">
                  <p className="text-xs font-bold text-slate-800 truncate" title={currentUser.name}>{currentUser.name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                    <p className="text-[9px] uppercase font-bold text-slate-400 truncate">
                      {currentUser.role === 'admin' ? 'Administrator System' : currentUser.role === 'guru' ? 'Guru Pembina' : `${currentUser.kelas} • ${currentUser.kelompok || 'Belum Ada Kelompok'}`}
                    </p>
                    {currentUser.role === 'siswa' && (
                      <button 
                        onClick={() => {
                          const newKel = prompt('Tentukan Nama Kelompok Anda:', currentUser.kelompok || '');
                          if (newKel !== null) {
                            handleUpdateKelompok(newKel.trim());
                          }
                        }}
                        className="text-slate-400 hover:text-[#1E3A8A] transition-all cursor-pointer p-0.5 rounded hover:bg-slate-200 shrink-0"
                        title="Tentukan / Ubah Kelompok"
                      >
                        <Settings className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-1.5 mt-1.5">
                {currentUser.role === 'admin' ? (
                  <button 
                    onClick={() => setIsSupabaseModalOpen(true)}
                    className="w-full py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-[10px] font-bold uppercase flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-emerald-200/80"
                  >
                    <Database className="w-3.5 h-3.5 text-emerald-600" />
                    Status Supabase (Admin)
                  </button>
                ) : (
                  <button 
                    type="button"
                    onClick={() => triggerToast('Akses Supabase terkunci. Hanya Administrator System (ADMIN GROWIN) yang dapat membuka status basis data.', 'error')}
                    className="w-full py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-lg text-[9px] font-bold uppercase flex items-center justify-center gap-1.5 border border-slate-200 cursor-pointer transition-colors"
                    title="Klik untuk informasi hak akses"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                    Akses Terkunci (Non-Admin)
                  </button>
                )}
                <button 
                  onClick={handleLogout}
                  className="w-full py-2 px-3 bg-white hover:bg-rose-50 text-rose-600 hover:text-rose-700 rounded-lg text-[10px] font-bold uppercase flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-slate-200 hover:border-rose-200"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Keluar Sesi
                </button>
              </div>
            </div>
          </aside>

          {/* MAIN CONTENT PANE */}
          <main className="flex-1 p-6 md:p-10 flex flex-col overflow-y-auto max-w-7xl mx-auto w-full">
            
            {/* Printable Kop Surat Header for window.print() */}
            <div className="print-only text-center mb-6 pb-4 border-b-2 border-slate-900">
              <h1 className="text-base font-extrabold text-slate-900 uppercase tracking-wide">
                KEMENTERIAN PENDIDIKAN, KEBUDAYAAN, RISET, DAN TEKNOLOGI
              </h1>
              <h2 className="text-xl font-black text-slate-900 uppercase">SMA NEGERI 3 MALANG</h2>
              <p className="text-xs text-slate-700">Jl. Sultan Agung No. 7, Malang, Jawa Timur | Sistem Informasi Monitoring CLEAR</p>
              <div className="mt-3 text-sm font-bold text-slate-900 uppercase border-t border-slate-300 pt-2">
                LAPORAN REKAPITULASI EVALUASI KELOMPOK, REFLEKSI DIRI &amp; ANTI-LABELING AKADEMIK
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Kelas: XII-A | Tanggal Cetak: {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
            
            {/* Quick role toggle cheatbar ONLY FOR ADMINISTRATOR */}
            {currentUser.role === 'admin' ? (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 bg-amber-50/70 border border-amber-200 px-5 py-3 rounded-2xl text-xs">
                <div className="flex items-center gap-2 font-bold text-amber-900">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  <span>Panel Kontrol Sistem Administrator (ADMIN GROWIN)</span>
                </div>
                {!showQuickToggle ? (
                  <button
                    type="button"
                    onClick={() => setShowQuickToggle(true)}
                    className="text-[10px] text-amber-800 hover:text-amber-950 font-bold flex items-center gap-1 transition-all uppercase tracking-wider cursor-pointer border border-dashed border-amber-300 px-2.5 py-1 rounded-md hover:bg-amber-100/50"
                  >
                    🔒 Buka Pintasan Sesi Demo (Khusus Admin)
                  </button>
                ) : (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-extrabold text-amber-800 uppercase tracking-widest flex items-center gap-1">
                      <ArrowRightLeft className="w-3 h-3 text-amber-700" /> Beralih Sesi:
                    </span>
                    <button 
                      onClick={() => handleSwitchSession('ADMIN GROWIN', 'GROWINMENANG')}
                      className={`px-2.5 py-1 rounded-lg font-bold uppercase text-[9px] cursor-pointer ${currentUser?.role === 'admin' ? 'bg-amber-600 text-white' : 'bg-white hover:bg-amber-100 text-slate-700 border border-amber-200'}`}
                    >
                      Admin Growin
                    </button>
                    <button 
                      onClick={() => handleSwitchSession('EVITA MUTMAINAH', 'EVITA123')}
                      className={`px-2.5 py-1 rounded-lg font-bold uppercase text-[9px] cursor-pointer ${currentUser?.name === 'EVITA MUTMAINAH' ? 'bg-[#1E3A8A] text-white' : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'}`}
                    >
                      Guru Evita
                    </button>
                    <button 
                      onClick={() => handleSwitchSession('WAHYU WIDIASTUTI', 'WAHYU123')}
                      className={`px-2.5 py-1 rounded-lg font-bold uppercase text-[9px] cursor-pointer ${currentUser?.name === 'WAHYU WIDIASTUTI' ? 'bg-[#1E3A8A] text-white' : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'}`}
                    >
                      Guru Wahyu
                    </button>
                    <button 
                      onClick={() => handleSwitchSession('LANTIP WICAKSANA', 'LANTIP123')}
                      className={`px-2.5 py-1 rounded-lg font-bold uppercase text-[9px] cursor-pointer ${currentUser?.name === 'LANTIP WICAKSANA' ? 'bg-[#1E3A8A] text-white' : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'}`}
                    >
                      Guru Lantip
                    </button>
                    <button 
                      onClick={() => handleSwitchSession('ACYUTA LINTAR BIMA ADIWANGSA', '21114')}
                      className={`px-2.5 py-1 rounded-lg font-bold uppercase text-[9px] cursor-pointer ${currentUser?.role === 'siswa' && currentUser?.name?.startsWith('ACYUTA') ? 'bg-[#1E3A8A] text-white' : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'}`}
                    >
                      Acyuta (Siswa)
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowQuickToggle(false)}
                      className="text-[9px] text-rose-600 hover:text-rose-800 font-extrabold underline pl-1 cursor-pointer"
                    >
                      Sembunyikan
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-white px-5 py-3 rounded-2xl border border-slate-200 text-xs text-slate-600 font-bold">
                <div className="flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-[#1E3A8A]" />
                  <span>SMA Negeri 3 Malang &bull; Kelas XII-A</span>
                </div>
                {currentUser.role === 'guru' ? (
                  <span className="text-[10px] bg-blue-50 text-[#1E3A8A] border border-blue-200 px-3 py-1 rounded-xl font-extrabold uppercase flex items-center gap-1.5">
                    <span>👩‍🏫 {currentUser.name}</span>
                    <span className="text-blue-300">|</span>
                    <span className="text-emerald-700">
                      {currentUser.name.includes("EVITA") ? "🔒 Akses: Sosiologi" : currentUser.name.includes("WAHYU") ? "🔒 Akses: Geografi" : "🔓 Akses: BK (Semua Mapel)"}
                    </span>
                  </span>
                ) : (
                  <span className="text-[10px] bg-slate-100 px-2.5 py-1 rounded-full font-bold uppercase text-slate-500">
                    Mode Siswa Mandiri
                  </span>
                )}
              </div>
            )}

            {/* TAB CONTENT: HOME */}
            {activeTab === 'home' && (
              <div className="space-y-6" id="section-home">
                {/* Admin Master Control Bar */}
                {currentUser?.role === 'admin' && (
                  <div className="bg-slate-900 text-white p-4 px-6 rounded-2xl shadow-md border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-left animate-fade-in">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-indigo-500/20 text-indigo-300 rounded-xl border border-indigo-500/30">
                        <ShieldCheck className="w-5 h-5 text-indigo-300" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-extrabold text-sm uppercase tracking-wider text-white">Modul Editor Master Administrator</h3>
                          <span className="bg-indigo-600 text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
                            Akses Penuh Edit / Hapus
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          Anda memiliki hak akses untuk mengubah semua teks/kata-kata, mengedit data kegiatan, validasi, refleksi, penilaian guru, serta mereset data.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAdminSettingsModalOpen(true)}
                        className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold uppercase tracking-wide cursor-pointer transition-all shadow-sm flex items-center gap-1.5"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        Edit Teks &amp; Judul Sistem
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsAdminResetModalOpen(true)}
                        className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold uppercase tracking-wide cursor-pointer transition-all shadow-sm flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset Data Massal
                      </button>
                    </div>
                  </div>
                )}

                {/* System Announcement Banner */}
                {systemSettings.announcement && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-2xl text-xs font-bold flex items-center gap-3 shadow-xs text-left animate-fade-in">
                    <Info className="w-5 h-5 text-amber-600 shrink-0" />
                    <div className="space-y-0.5">
                      <span className="text-[10px] uppercase font-black tracking-widest text-amber-700 block">Pengumuman Administrator:</span>
                      <p className="text-slate-800 leading-relaxed font-semibold">{systemSettings.announcement}</p>
                    </div>
                  </div>
                )}

                {/* Dashboard Banner */}
                <div className="bg-gradient-to-r from-[#1E3A8A] to-blue-800 text-white rounded-3xl p-8 sm:p-10 shadow-lg relative overflow-hidden text-left">
                  <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-white/5 rounded-full blur-2xl"></div>
                  <div className="relative z-10 space-y-3">
                    <span className="text-[10px] bg-white/20 font-bold uppercase tracking-widest px-3 py-1 rounded-full text-blue-100 border border-white/10">
                      {systemSettings.systemTitle || 'CLEAR'}
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight uppercase leading-snug">
                      {systemSettings.systemSubtitle || 'Collaborative Logbook for Evaluation and Anti-Labelling Reform'}
                    </h2>
                    <p className="text-xs sm:text-sm text-blue-100 max-w-2xl leading-relaxed">
                      Platform logbook digital terpadu untuk merekam kontribusi kerja kelompok, validasi teman kelompok, dan refleksi mandiri siswa secara transparan demi menghadirkan evaluasi yang adil, akurat, serta menghargai setiap proses belajar siswa.
                    </p>
                  </div>
                </div>

                {/* Dashboard Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0">
                      <Users className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Anggota Kelas XII-A</p>
                      <p className="text-xl font-extrabold text-[#1E3A8A]">{STUDENT_ROSTER.length} Siswa</p>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Validasi Terisi</p>
                      <p className="text-xl font-extrabold text-emerald-600">
                        {currentUser.role === 'guru' || currentUser.role === 'admin' ? displayedValidationsForGuru.length : validations.length} Data
                      </p>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                      <RefreshCw className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Refleksi Mandiri</p>
                      <p className="text-xl font-extrabold text-sky-600">{currentUser.role === 'guru' || currentUser.role === 'admin' ? displayedReflectionsForGuru.length : (reflectionAnswers.q1 ? '1 Selesai' : '0 Belum Diisi')}</p>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                      <FileText className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Logbook Kegiatan</p>
                      <p className="text-xl font-extrabold text-amber-600">{currentUser.role === 'guru' || currentUser.role === 'admin' ? myGroupActivities.length : activities.length} Kelompok</p>
                    </div>
                  </div>
                </div>

                {/* Info Card / Next Steps */}
                <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 text-left space-y-6">
                  <h3 className="text-lg font-bold text-[#1E3A8A] flex items-center gap-2">
                    <Info className="w-5 h-5 text-[#1E3A8A]" /> Panduan Pengisian Sistem CLEAR
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs leading-relaxed text-slate-600">
                    <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="inline-flex w-6 h-6 rounded-full bg-[#1E3A8A] text-white font-bold items-center justify-center text-xs">1</span>
                      <h4 className="font-bold text-slate-800">1. Logbook Kegiatan Kelompok</h4>
                      <p>Kelola data kelompok belajar Anda dengan menginput nama kelompok, mata pelajaran, daftar anggota, jadwal pengerjaan, rincian pembagian tugas, serta foto bukti dokumentasi.</p>
                    </div>
                    <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="inline-flex w-6 h-6 rounded-full bg-[#1E3A8A] text-white font-bold items-center justify-center text-xs">2</span>
                      <h4 className="font-bold text-slate-800">2. Validasi Teman Kelompok</h4>
                      <p>Berikan evaluasi dan apresiasi secara objektif kepada setiap teman satu kelompok berdasarkan aspek Kontribusi Lapangan, Tanggung Jawab, dan Kerja Sama Tim.</p>
                    </div>
                    <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="inline-flex w-6 h-6 rounded-full bg-[#1E3A8A] text-white font-bold items-center justify-center text-xs">3</span>
                      <h4 className="font-bold text-slate-800">3. Refleksi Mandiri &amp; Rekap Nilai</h4>
                      <p>Jawab 4 pertanyaan refleksi diri mengenai proses pengerjaan tugas Anda. Seluruh hasil penilaian akan terangkum secara otomatis, adil, dan transparan.</p>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-start gap-3">
                    <button 
                      onClick={() => setActiveTab('kegiatan')}
                      className="px-5 py-2.5 bg-[#1E3A8A] hover:bg-[#1e40af] text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer"
                    >
                      Buka Logbook Kegiatan
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: KEGIATAN BERKELOMPOK */}
            {activeTab === 'kegiatan' && (
              <div className="space-y-6 animate-fade-in" id="section-kegiatan">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-left">
                  <div>
                    <h2 className="text-2xl font-black text-[#1E3A8A] uppercase tracking-wide">Kegiatan Berkelompok</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Kelola data kelompok belajar, rincian pembagian tugas, estimasi waktu, dan unggahan bukti riil pengerjaan.</p>
                  </div>

                  {currentUser.role === 'siswa' && (
                    <div className="w-full bg-amber-50 border border-amber-200/90 rounded-2xl p-3.5 px-4 text-xs text-amber-900 flex items-start gap-3 shadow-xs">
                      <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="font-extrabold text-amber-950 uppercase tracking-wider text-[11px]">Aturan Akses Logbook Siswa</p>
                        <p className="text-[11px] text-amber-800 leading-relaxed">
                          Pada menu <strong>Kegiatan Berkelompok</strong> ini, Anda hanya dapat melihat dan mengedit logbook kelompok Anda sendiri. Logbook anggota/kelompok lain tidak dapat dilihat di sini dan hanya bisa diakses pada menu <strong className="text-[#1E3A8A]">Validasi Personal</strong> saat melakukan evaluasi teman kelompok.
                        </p>
                      </div>
                    </div>
                  )}

                  {!isEditingActivity && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={handleResetActivities}
                        className="inline-flex items-center gap-1.5 py-2.5 px-3.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold uppercase rounded-xl shadow-sm cursor-pointer transition-all"
                        title="Reset seluruh data kelompok"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
                        Reset Kelompok
                      </button>
                      <button
                        onClick={() => {
                          setActivityForm({
                            name: currentUser.role === 'siswa' ? (currentUser.kelompok || '') : '',
                            subject: selectedValidationSubject || '',
                            members: currentUser.name,
                            startDate: new Date().toISOString().split('T')[0],
                            dueDate: new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0],
                            status: 'Aktif',
                            contributionDesc: '',
                            simulatedDocUrl: ''
                          });
                          setIsEditingActivity(true);
                        }}
                        className="inline-flex items-center gap-2 py-2.5 px-4 bg-[#1E3A8A] hover:bg-[#1e40af] text-white text-xs font-bold uppercase rounded-xl shadow-md cursor-pointer transition-all"
                      >
                        <Plus className="w-4 h-4" />
                        Tambah Kegiatan
                      </button>
                    </div>
                  )}
                </div>

                {isEditingActivity ? (
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md text-left max-w-3xl">
                    <div className="border-b border-slate-100 pb-3 mb-5">
                      <h3 className="text-sm font-bold text-[#1E3A8A] uppercase tracking-wider">Formulir Logbook Kegiatan Kelompok</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">Silakan isi detail aktivitas pengerjaan kelompok secara berkala.</p>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">Nama Kelompok *</label>
                        <input 
                          type="text" 
                          value={activityForm.name}
                          onChange={(e) => setActivityForm({ ...activityForm, name: e.target.value.toUpperCase() })}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-1 focus:ring-[#1E3A8A] focus:outline-none uppercase"
                          placeholder="Contoh: KELOMPOK BERDIKARI"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">Mata Pelajaran *</label>
                        {lockedTeacherSubject ? (
                          <div className="space-y-1">
                            <input 
                              type="text" 
                              value={lockedTeacherSubject}
                              readOnly
                              className="w-full p-2.5 bg-slate-100 border border-slate-300 rounded-xl text-xs font-bold text-[#1E3A8A] focus:outline-none uppercase cursor-not-allowed"
                            />
                            <span className="text-[9px] font-extrabold text-[#1E3A8A] bg-blue-100 px-2 py-0.5 rounded-md inline-block">
                              🔒 Khusus Mapel {lockedTeacherSubject} ({currentUser.name})
                            </span>
                          </div>
                        ) : (
                          <input 
                            type="text" 
                            value={activityForm.subject}
                            onChange={(e) => setActivityForm({ ...activityForm, subject: e.target.value.toUpperCase() })}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-1 focus:ring-[#1E3A8A] focus:outline-none uppercase"
                            placeholder="Contoh: MATEMATIKA / SOSIOLOGI"
                            required
                          />
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">Daftar Anggota Kelompok *</label>
                        <div className="flex flex-col sm:flex-row gap-2 mb-2 w-full">
                          {currentUser.role === 'guru' ? (
                            <select 
                              id="add-member-selector"
                              className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none flex-grow"
                              defaultValue=""
                            >
                              <option value="" disabled>Pilih Teman Sekelas untuk Ditambahkan...</option>
                              {STUDENT_ROSTER.filter(
                                s => s.name.toLowerCase() !== currentUser.name.toLowerCase()
                              ).map(s => (
                                <option key={s.nis} value={s.name}>{s.name}</option>
                              ))}
                            </select>
                          ) : (
                            <div className="relative flex-grow">
                              <input 
                                id="add-member-input"
                                type="text"
                                value={memberSearchVal}
                                onChange={(e) => {
                                  setMemberSearchVal(e.target.value.toUpperCase());
                                  setShowMemberSuggestions(true);
                                }}
                                onFocus={() => setShowMemberSuggestions(true)}
                                onBlur={() => {
                                  setTimeout(() => setShowMemberSuggestions(false), 200);
                                }}
                                placeholder="Ketik Nama Lengkap Teman..."
                                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none uppercase font-sans"
                              />
                              {showMemberSuggestions && (
                                <div className="absolute left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg z-50 divide-y divide-slate-100 text-left">
                                  {STUDENT_ROSTER.filter(s => 
                                    s.name.toLowerCase().includes(memberSearchVal.toLowerCase()) &&
                                    s.name.toLowerCase() !== currentUser?.name?.toLowerCase()
                                  ).map(s => (
                                    <div
                                      key={s.nis}
                                      onMouseDown={() => {
                                        setMemberSearchVal(s.name.toUpperCase());
                                        setShowMemberSuggestions(false);
                                      }}
                                      className="px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer uppercase transition-colors"
                                    >
                                      {s.name}
                                    </div>
                                  ))}
                                  {STUDENT_ROSTER.filter(s => 
                                    s.name.toLowerCase().includes(memberSearchVal.toLowerCase()) &&
                                    s.name.toLowerCase() !== currentUser?.name?.toLowerCase()
                                  ).length === 0 && (
                                    <div className="px-3 py-2 text-xs text-slate-400 italic">Nama tidak cocok. Tetap klik "+ Tambah" untuk input baru.</div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const sel = currentUser.role === 'guru'
                                ? (document.getElementById('add-member-selector') as HTMLSelectElement).value
                                : memberSearchVal.trim().toUpperCase();
                              if (sel) {
                                const currentMembers = activityForm.members ? activityForm.members.split(',').map(m => m.trim()) : [];
                                if (currentMembers.map(m => m.toLowerCase()).includes(sel.toLowerCase())) {
                                  triggerToast('Siswa ini sudah ada dalam daftar anggota!', 'error');
                                  return;
                                }
                                currentMembers.push(sel.toUpperCase());
                                setActivityForm({
                                  ...activityForm,
                                  members: currentMembers.join(', ')
                                });
                                triggerToast(`Ditambahkan ke kelompok: ${sel}`, 'success');
                                if (currentUser.role !== 'guru') {
                                  setMemberSearchVal('');
                                } else {
                                  const selectEl = document.getElementById('add-member-selector') as HTMLSelectElement;
                                  if (selectEl) selectEl.value = '';
                                }
                              } else {
                                triggerToast(currentUser.role === 'guru' ? 'Pilih teman terlebih dahulu!' : 'Tuliskan nama teman terlebih dahulu!', 'error');
                              }
                            }}
                            className="px-4 py-2.5 bg-[#1E3A8A] hover:bg-[#1e40af] text-white text-xs font-bold rounded-xl uppercase cursor-pointer shrink-0"
                          >
                            + Tambah Anggota
                          </button>
                        </div>
                        <textarea 
                          rows={2}
                          value={activityForm.members}
                          onChange={(e) => setActivityForm({ ...activityForm, members: e.target.value.toUpperCase() })}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-1 focus:ring-[#1E3A8A] focus:outline-none uppercase"
                          placeholder="Daftar nama lengkap seluruh anggota kelompok dipisahkan koma..."
                          required
                        />
                        <p className="text-[10px] text-slate-400 mt-1">Anda juga dapat mengetik atau mengedit langsung nama-nama di atas dipisahkan oleh tanda koma.</p>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">Tanggal Mulai *</label>
                        <input 
                          type="date" 
                          value={activityForm.startDate}
                          onChange={(e) => setActivityForm({ ...activityForm, startDate: e.target.value })}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-1 focus:ring-[#1E3A8A] focus:outline-none"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">Batas Waktu (Deadline) *</label>
                        <input 
                          type="date" 
                          value={activityForm.dueDate}
                          onChange={(e) => setActivityForm({ ...activityForm, dueDate: e.target.value })}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-1 focus:ring-[#1E3A8A] focus:outline-none"
                          required
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">Deskripsi Detail Kontribusi &amp; Estimasi Waktu Pengerjaan *</label>
                        <textarea 
                          rows={3}
                          value={activityForm.contributionDesc}
                          onChange={(e) => setActivityForm({ ...activityForm, contributionDesc: e.target.value.toUpperCase() })}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-1 focus:ring-[#1E3A8A] focus:outline-none uppercase"
                          placeholder="Jelaskan kontribusi masing-masing anggota dan estimasi pengerjaan lapangan..."
                          required
                        />
                      </div>

                      <div className="sm:col-span-2 space-y-2 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80 text-left">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <label className="block text-[10px] font-extrabold text-[#1E3A8A] uppercase tracking-wider flex items-center gap-1.5">
                            <Upload className="w-3.5 h-3.5 text-[#1E3A8A]" />
                            Dokumentasi Bukti Pengerjaan (Wajib)*
                          </label>
                          <div className="flex gap-1.5 text-[10px]">
                            <button
                              type="button"
                              onClick={() => setDocInputType('file')}
                              className={`px-3 py-1 rounded-lg font-bold uppercase transition-all cursor-pointer ${
                                docInputType === 'file'
                                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              📁 Unggah File Device
                            </button>
                            <button
                              type="button"
                              onClick={() => setDocInputType('link')}
                              className={`px-3 py-1 rounded-lg font-bold uppercase transition-all cursor-pointer ${
                                docInputType === 'link'
                                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              🔗 Link Tautan Web
                            </button>
                          </div>
                        </div>

                        {docInputType === 'file' ? (
                          <div className="space-y-2 pt-1">
                            <input
                              type="file"
                              id="doc-file-input"
                              accept="image/*,.pdf,.doc,.docx"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  if (file.size > 8 * 1024 * 1024) {
                                    triggerToast('Ukuran file maksimal 8MB!', 'error');
                                    return;
                                  }
                                  const reader = new FileReader();
                                  reader.onload = (event) => {
                                    const res = event.target?.result as string;
                                    setActivityForm({ ...activityForm, simulatedDocUrl: res });
                                    triggerToast(`File "${file.name}" berhasil diunggah dari device!`, 'success');
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                              className="hidden"
                            />
                            <div className="flex flex-wrap items-center gap-3">
                              <label
                                htmlFor="doc-file-input"
                                className="px-4 py-2 bg-white hover:bg-blue-50 border border-blue-200 rounded-xl font-bold text-xs text-[#1E3A8A] cursor-pointer inline-flex items-center gap-2 shadow-2xs transition-all"
                              >
                                <Upload className="w-4 h-4 text-[#1E3A8A]" />
                                Pilih File dari Device (HP / Laptop)
                              </label>
                              {activityForm.simulatedDocUrl && activityForm.simulatedDocUrl.startsWith('data:') && (
                                <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
                                  <span className="text-[10px] font-bold text-emerald-800">✅ File Siap Terlampir</span>
                                  <button
                                    type="button"
                                    onClick={() => setActivityForm({ ...activityForm, simulatedDocUrl: '' })}
                                    className="text-[10px] text-rose-600 font-extrabold hover:underline cursor-pointer"
                                  >
                                    Hapus File
                                  </button>
                                </div>
                              )}
                            </div>
                            {activityForm.simulatedDocUrl && activityForm.simulatedDocUrl.startsWith('data:image') && (
                              <div className="mt-2">
                                <img
                                  src={activityForm.simulatedDocUrl}
                                  alt="Preview Dokumentasi"
                                  className="w-32 h-24 object-cover rounded-xl border border-slate-300 shadow-xs"
                                />
                              </div>
                            )}
                            <p className="text-[10px] text-slate-400">Unggah foto atau dokumen pengerjaan langsung dari memori HP/Laptop Anda (JPG, PNG, PDF, DOCX).</p>
                          </div>
                        ) : (
                          <div className="space-y-1 pt-1">
                            <input
                              type="url"
                              value={activityForm.simulatedDocUrl}
                              onChange={(e) => setActivityForm({ ...activityForm, simulatedDocUrl: e.target.value })}
                              className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:ring-1 focus:ring-[#1E3A8A] focus:outline-none"
                              placeholder="https://drive.google.com/file/d/..."
                            />
                            <p className="text-[10px] text-slate-400">Pastikan tautan link diawali dengan <strong>http://</strong> atau <strong>https://</strong> (seperti tautan Google Drive / Cloud storage).</p>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">Status Proyek</label>
                        <select
                          value={activityForm.status}
                          onChange={(e) => setActivityForm({ ...activityForm, status: e.target.value as any })}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-1 focus:ring-[#1E3A8A] focus:outline-none"
                        >
                          <option value="Aktif">Aktif (Sedang Berjalan)</option>
                          <option value="Selesai">Selesai (Sudah Dikumpulkan)</option>
                          <option value="Tertunda">Tertunda</option>
                        </select>
                      </div>
                    </div>

                    <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={() => setIsEditingActivity(false)}
                        className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveActivity}
                        className="px-5 py-2.5 bg-[#1E3A8A] hover:bg-[#1e40af] text-white rounded-xl text-xs font-bold uppercase transition-all cursor-pointer"
                      >
                        Simpan Logbook
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6 text-left">
                    {myGroupActivities.length === 0 ? (
                      <div className="p-8 bg-white border border-slate-200 rounded-2xl flex flex-col items-center justify-center text-center max-w-xl mx-auto space-y-4 shadow-sm">
                        <div className="w-16 h-16 bg-blue-50 text-[#1E3A8A] rounded-full flex items-center justify-center">
                          <Users className="w-8 h-8" />
                        </div>
                        <div className="space-y-1.5">
                          <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Belum Ada Kegiatan Kelompok Anda</h4>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            Belum ada entri logbook kelompok terdaftar yang Anda buat untuk <strong className="uppercase text-[#1E3A8A]">{currentUser?.name}</strong>. Di menu ini, Anda hanya dapat melihat dan mengelola logbook kelompok yang Anda buat sendiri.
                          </p>
                          <p className="text-[11px] text-slate-400 italic">
                            (Logbook milik anggota kelompok lain hanya dapat Anda lihat dan periksa pada menu <b>Validasi Personal</b> saat memberikan penilaian peer-review).
                          </p>
                        </div>
                        <button
                          onClick={() => setIsEditingActivity(true)}
                          className="px-4 py-2 bg-[#1E3A8A] hover:bg-[#1e40af] text-white text-xs font-bold rounded-lg uppercase tracking-wider cursor-pointer"
                        >
                          + Tambah / Daftarkan Kelompok Baru
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {myGroupActivities.map((act) => (
                          <div key={act.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between">
                            
                            {/* Academic styled layout: Header */}
                            <div className="bg-[#E3EFFC] px-5 py-4 border-b border-slate-200 flex justify-between items-center">
                              <div>
                                <h3 className="text-xs font-bold text-[#1E3A8A] uppercase tracking-wider">{act.name}</h3>
                                <span className="text-[10px] text-slate-500 font-bold uppercase mt-0.5 block">{act.subject}</span>
                              </div>
                              <span className={`px-2.5 py-1 text-[9px] font-extrabold uppercase rounded-full border ${
                                act.status === 'Selesai' 
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : act.status === 'Aktif'
                                  ? 'bg-blue-50 text-[#1E3A8A] border-blue-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}>
                                {act.status}
                              </span>
                            </div>

                            {/* Detailed Vertical Information table */}
                            <table className="min-w-full text-[11px] border-collapse text-left">
                              <tbody className="divide-y divide-slate-100">
                                <tr>
                                  <td className="w-1/3 px-4 py-2.5 bg-slate-50/50 text-slate-500 font-bold uppercase tracking-wider">Anggota Kelompok</td>
                                  <td className="w-2/3 px-4 py-2.5 font-semibold text-slate-700">{act.members}</td>
                                </tr>
                                <tr>
                                  <td className="px-4 py-2.5 bg-slate-50/50 text-slate-500 font-bold uppercase tracking-wider">Durasi Proyek</td>
                                  <td className="px-4 py-2.5 font-mono text-slate-700">{act.startDate} &mdash; {act.dueDate}</td>
                                </tr>
                                <tr>
                                  <td className="px-4 py-2.5 bg-slate-50/50 text-slate-500 font-bold uppercase tracking-wider">Rincian Kontribusi</td>
                                  <td className="px-4 py-2.5 text-slate-600 font-medium leading-relaxed whitespace-pre-wrap">{act.contributionDesc || "Tidak ada deskripsi"}</td>
                                </tr>
                                {act.simulatedDocUrl && (
                                  <tr>
                                    <td className="px-4 py-2.5 bg-slate-50/50 text-slate-500 font-bold uppercase tracking-wider">Dokumentasi</td>
                                    <td className="px-4 py-2.5">
                                      <a href={act.simulatedDocUrl} target="_blank" rel="noreferrer" className="inline-block mt-1">
                                        <img 
                                          src={act.simulatedDocUrl} 
                                          alt="Bukti Pengerjaan" 
                                          className="w-28 h-20 object-cover rounded-lg border border-slate-200 hover:opacity-90"
                                          referrerPolicy="no-referrer"
                                        />
                                      </a>
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>

                            {/* Action Card Button */}
                            <div className="bg-slate-50/80 p-3 px-4 flex justify-between items-center border-t border-slate-100">
                              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Kode: {act.id}</span>
                              <div className="flex items-center gap-2">
                                <button 
                                  onClick={() => handleDeleteActivity(act.id, act.name)}
                                  className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-lg text-[9px] uppercase cursor-pointer flex items-center gap-1 transition-all"
                                  title="Hapus kelompok ini"
                                >
                                  <Trash2 className="w-3 h-3 text-rose-600" />
                                  Hapus
                                </button>
                                <button 
                                  onClick={() => {
                                    setActivityForm({
                                      name: act.name,
                                      subject: act.subject,
                                      members: act.members,
                                      startDate: act.startDate,
                                      dueDate: act.dueDate,
                                      status: act.status,
                                      contributionDesc: act.contributionDesc || '',
                                      simulatedDocUrl: act.simulatedDocUrl || ''
                                    });
                                    setIsEditingActivity(true);
                                  }}
                                  className="px-3 py-1 bg-white hover:bg-slate-100 text-[#1E3A8A] border border-slate-200 font-bold rounded-lg text-[9px] uppercase cursor-pointer transition-all"
                                >
                                  Ubah Isian
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: VALIDASI PERSONAL */}
            {activeTab === 'validasi' && (
              <div className="space-y-6 animate-fade-in" id="section-validasi">
                <div className="text-left space-y-1">
                  <h2 className="text-2xl font-black text-[#1E3A8A] uppercase tracking-wide">Validasi Teman Kelompok</h2>
                  <p className="text-xs text-slate-500">Berikan validasi performa teman kelompok Anda untuk mata pelajaran terpilih secara obyektif demi penjaminan transparansi nilai tanpa bias pelabelan.</p>
                </div>

                {/* Siswa Peer Evaluator Panel */}
                {currentUser.role === 'siswa' && (
                  <div className="space-y-5">
                    
                    {/* Logbook Inspection Info Notice */}
                    <div className="bg-blue-50/90 border border-blue-200 rounded-2xl p-3.5 px-4 text-xs text-blue-900 flex items-start gap-3 shadow-xs text-left">
                      <BookOpen className="w-4 h-4 text-[#1E3A8A] shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="font-extrabold text-[#1E3A8A] uppercase tracking-wider text-[11px]">Akses Logbook Anggota Kelompok</p>
                        <p className="text-[11px] text-slate-700 leading-relaxed">
                          Sesuai aturan privasi, logbook anggota kelompok lain hanya dapat dibuka di bagian ini. Klik tombol <strong className="text-[#1E3A8A]">"👁️ Lihat Jawaban Logbook"</strong> pada nama rekan di bawah ini untuk memeriksa rincian pengerjaan, foto dokumentasi, dan jawaban refleksi rekan sebagai dasar penilaian objektif Anda.
                        </p>
                      </div>
                    </div>
                    
                    {/* Subject Selector Bar */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-left">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase text-[#1E3A8A] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md">
                          Mata Pelajaran Validasi
                        </span>
                        <h3 className="text-sm font-extrabold text-slate-800 mt-1 uppercase">Masukkan Mata Pelajaran Yang Ingin Dinilai:</h3>
                      </div>
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        {lockedTeacherSubject ? (
                          <div className="px-3 py-2 bg-blue-50 border border-blue-200 rounded-xl font-extrabold text-xs text-[#1E3A8A] flex items-center gap-1.5">
                            <span>🔒 Terkunci Khusus Mapel {lockedTeacherSubject}</span>
                          </div>
                        ) : (
                          <input
                            type="text"
                            value={selectedValidationSubject}
                            onChange={(e) => setSelectedValidationSubject(e.target.value.toUpperCase())}
                            placeholder="Ketik nama mata pelajaran..."
                            className="w-full sm:w-64 px-4 py-2 bg-slate-50 border border-slate-300 rounded-xl font-extrabold text-xs text-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A] uppercase"
                          />
                        )}
                      </div>
                    </div>



                    {/* Add Individual classmate search if they want to validate someone else */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-left">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-slate-800">Evaluasi Rekan Kelompok Tambahan</span>
                        <p className="text-[10px] text-slate-500">Gunakan tombol ini jika Anda ingin menilai rekan di luar daftar standar.</p>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <input 
                            id="classmate-input"
                            type="text"
                            value={classmateSearchVal}
                            onChange={(e) => {
                              setClassmateSearchVal(e.target.value.toUpperCase());
                              setShowClassmateSuggestions(true);
                            }}
                            onFocus={() => setShowClassmateSuggestions(true)}
                            onBlur={() => {
                              // delay so click on suggestion has time to trigger
                              setTimeout(() => setShowClassmateSuggestions(false), 200);
                            }}
                            placeholder="Ketik Nama Lengkap Rekan..."
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none uppercase w-64 md:w-80"
                          />
                          {showClassmateSuggestions && (
                            <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg z-50 divide-y divide-slate-100 text-left">
                              {STUDENT_ROSTER.filter(s => 
                                s.name.toLowerCase().includes(classmateSearchVal.toLowerCase()) &&
                                s.name.toLowerCase() !== currentUser?.name?.toLowerCase()
                              ).map(s => (
                                <div
                                  key={s.nis}
                                  onMouseDown={() => {
                                    setClassmateSearchVal(s.name.toUpperCase());
                                    setShowClassmateSuggestions(false);
                                  }}
                                  className="px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer uppercase transition-colors"
                                >
                                  {s.name}
                                </div>
                              ))}
                              {STUDENT_ROSTER.filter(s => 
                                s.name.toLowerCase().includes(classmateSearchVal.toLowerCase()) &&
                                s.name.toLowerCase() !== currentUser?.name?.toLowerCase()
                              ).length === 0 && (
                                <div className="px-3 py-2 text-xs text-slate-400 italic">Nama tidak cocok. Tetap klik "Tambah" untuk input baru.</div>
                              )}
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            const sel = classmateSearchVal.trim().toUpperCase();
                            if (sel) {
                              handleAddCustomValidation(sel);
                              setClassmateSearchVal('');
                            } else {
                              triggerToast('Silakan tuliskan nama rekan terlebih dahulu!', 'error');
                            }
                          }}
                          className="px-3 py-2 bg-[#1E3A8A] hover:bg-[#1e40af] text-white text-xs font-bold rounded-lg uppercase cursor-pointer"
                        >
                          Tambah
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto bg-white rounded-3xl border border-slate-200 shadow-sm">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                        <thead className="bg-[#E3EFFC] text-[#1E3A8A]">
                          <tr>
                            <th scope="col" className="w-12 px-4 py-3.5 text-center font-bold uppercase tracking-wider">No</th>
                            <th scope="col" className="px-5 py-3.5 font-bold uppercase tracking-wider">Nama Rekan</th>
                            <th scope="col" className="px-3 py-3.5 font-bold uppercase tracking-wider">Kontribusi Lapangan</th>
                            <th scope="col" className="px-3 py-3.5 font-bold uppercase tracking-wider">Tanggung Jawab</th>
                            <th scope="col" className="px-3 py-3.5 font-bold uppercase tracking-wider">Kerja Sama Tim</th>
                            <th scope="col" className="px-5 py-3.5 font-bold uppercase tracking-wider">Catatan Tambahan</th>
                            <th scope="col" className="w-12 px-3 py-3.5 text-center text-slate-400 font-bold uppercase"></th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-slate-100">
                          {!selectedValidationSubject.trim() ? (
                            <tr>
                              <td colSpan={7} className="px-4 py-8 text-center text-slate-500 font-semibold italic">
                                Silakan ketik atau pilih mata pelajaran terlebih dahulu di kolom di atas untuk menampilkan data rekan kelompok.
                              </td>
                            </tr>
                          ) : peerEvaluations.filter(row => row.studentName.toLowerCase() !== currentUser?.name?.toLowerCase()).length === 0 ? (
                            <tr>
                              <td colSpan={7} className="px-4 py-8 text-center text-slate-500 font-semibold italic">
                                Belum ada entri teman kelompok terdaftar untuk mata pelajaran "<strong className="text-[#1E3A8A] uppercase">{selectedValidationSubject}</strong>". Silakan buat logbook kelompok di menu Kegiatan Berkelompok atau gunakan tombol "Tambah" di atas jika ingin menambahkan rekan secara manual.
                              </td>
                            </tr>
                          ) : (
                            peerEvaluations
                              .filter(row => row.studentName.toLowerCase() !== currentUser?.name?.toLowerCase())
                              .map((row, idx) => (
                              <React.Fragment key={row.studentName}>
                              <tr className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-4 py-3.5 text-center font-bold text-slate-400">{idx + 1}</td>
                                <td className="px-5 py-3.5 text-left">
                                  <p className="font-extrabold text-slate-800 uppercase whitespace-nowrap">{row.studentName}</p>
                                  <button
                                    type="button"
                                    onClick={() => setExpandedPeerName(expandedPeerName === row.studentName ? null : row.studentName)}
                                    className={`mt-1 text-[10px] px-2.5 py-1 rounded-lg font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
                                      expandedPeerName === row.studentName 
                                        ? 'bg-[#1E3A8A] text-white shadow-xs' 
                                        : 'bg-blue-50 text-[#1E3A8A] hover:bg-blue-100 border border-blue-200/80'
                                    }`}
                                  >
                                    <BookOpen className="w-3 h-3 text-blue-600" />
                                    {expandedPeerName === row.studentName ? 'Sembunyikan Jawaban' : '👁️ Lihat Jawaban Logbook'}
                                  </button>
                                </td>
                                
                                {/* Dropdown Kontribusi */}
                                <td className="px-3 py-3.5">
                                  <select
                                    value={row.contribution}
                                    onChange={(e) => {
                                      const copy = [...peerEvaluations];
                                      copy[idx].contribution = e.target.value as any;
                                      setPeerEvaluations(copy);
                                    }}
                                    className="p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-semibold focus:ring-1 focus:ring-[#1E3A8A] focus:outline-none w-36"
                                  >
                                    <option value="">Pilih...</option>
                                    <option value="Sangat Baik">Sangat Baik</option>
                                    <option value="Baik">Baik</option>
                                    <option value="Cukup">Cukup</option>
                                    <option value="Kurang">Kurang</option>
                                    <option value="Sangat Kurang">Sangat Kurang</option>
                                  </select>
                                </td>

                                {/* Dropdown Tanggung Jawab */}
                                <td className="px-3 py-3.5">
                                  <select
                                    value={row.responsibility}
                                    onChange={(e) => {
                                      const copy = [...peerEvaluations];
                                      copy[idx].responsibility = e.target.value as any;
                                      setPeerEvaluations(copy);
                                    }}
                                    className="p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-semibold focus:ring-1 focus:ring-[#1E3A8A] focus:outline-none w-36"
                                  >
                                    <option value="">Pilih...</option>
                                    <option value="Sangat Baik">Sangat Baik</option>
                                    <option value="Baik">Baik</option>
                                    <option value="Cukup">Cukup</option>
                                    <option value="Kurang">Kurang</option>
                                    <option value="Sangat Kurang">Sangat Kurang</option>
                                  </select>
                                </td>

                                {/* Dropdown Kerja Sama */}
                                <td className="px-3 py-3.5">
                                  <select
                                    value={row.cooperation}
                                    onChange={(e) => {
                                      const copy = [...peerEvaluations];
                                      copy[idx].cooperation = e.target.value as any;
                                      setPeerEvaluations(copy);
                                    }}
                                    className="p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-semibold focus:ring-1 focus:ring-[#1E3A8A] focus:outline-none w-36"
                                  >
                                    <option value="">Pilih...</option>
                                    <option value="Sangat Baik">Sangat Baik</option>
                                    <option value="Baik">Baik</option>
                                    <option value="Cukup">Cukup</option>
                                    <option value="Kurang">Kurang</option>
                                    <option value="Sangat Kurang">Sangat Kurang</option>
                                  </select>
                                </td>

                                {/* Catatan / Keterangan */}
                                <td className="px-5 py-3.5">
                                  <input 
                                    type="text" 
                                    value={row.notes}
                                    onChange={(e) => {
                                      const copy = [...peerEvaluations];
                                      copy[idx].notes = e.target.value;
                                      setPeerEvaluations(copy);
                                    }}
                                    placeholder="Tuliskan catatan riil tentang rekan ini..."
                                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                                  />
                                </td>

                                {/* Remove row */}
                                <td className="px-2 py-3.5 text-center">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const copy = [...peerEvaluations];
                                      copy.splice(idx, 1);
                                      setPeerEvaluations(copy);
                                    }}
                                    className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                                    title="Hapus baris"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>

                              {/* Interactive Logbook & Answer Viewer for this peer */}
                              {expandedPeerName === row.studentName && (
                                <tr>
                                  <td colSpan={7} className="bg-blue-50/70 p-5 border-y border-blue-200 text-left space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 pb-2.5">
                                      <div className="flex items-center gap-2">
                                        <BookOpen className="w-4 h-4 text-[#1E3A8A]" />
                                        <h4 className="text-xs font-black uppercase text-[#1E3A8A] tracking-wider">
                                          Logbook, Jawaban &amp; Bukti Pengerjaan Kelompok: <span className="text-blue-900 font-extrabold">{row.studentName}</span>
                                        </h4>
                                      </div>
                                      <span className="text-[9px] bg-blue-100 text-blue-900 font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                                        Acuan Penilaian Obyektif
                                      </span>
                                    </div>

                                    {/* Find matching activities created by this peer (excluding logged-in student's own logbook) */}
                                    {(() => {
                                      const peerActs = activities.filter(act => {
                                        // Never show logged-in student's own created logbook here
                                        if (act.createdBy && act.createdBy.toLowerCase() === currentUser?.name?.toLowerCase()) {
                                          return false;
                                        }
                                        if (act.createdBy) {
                                          return act.createdBy.toLowerCase() === row.studentName.toLowerCase();
                                        }
                                        return act.members && act.members.toLowerCase().includes(row.studentName.toLowerCase());
                                      });

                                      const peerRef = reflections.find(r => 
                                        r.studentName && r.studentName.toLowerCase() === row.studentName.toLowerCase()
                                      );

                                      if (peerActs.length === 0 && !peerRef) {
                                        return (
                                          <div className="bg-white p-4 rounded-2xl border border-slate-200 text-xs text-slate-600 flex flex-col sm:flex-row items-center justify-between gap-3">
                                            <div>
                                              <p className="font-extrabold text-slate-800">
                                                Belum ada logbook terdaftar khusus untuk <span className="text-[#1E3A8A] uppercase">{row.studentName}</span>.
                                              </p>
                                              <p className="text-[11px] text-slate-500 mt-0.5">
                                                Pastikan nama rekan ini dimasukkan dalam "Daftar Anggota Kelompok" di menu Kegiatan Berkelompok agar hasil pengerjaan logbook kelompok otomatis terhubung di sini.
                                              </p>
                                            </div>
                                            <button
                                              onClick={() => {
                                                setActivityForm(prev => ({
                                                  ...prev,
                                                  subject: selectedValidationSubject,
                                                  members: prev.members ? `${prev.members}, ${row.studentName}` : `${currentUser?.name || ''}, ${row.studentName}`
                                                }));
                                                setActiveTab('kegiatan');
                                                setIsEditingActivity(true);
                                              }}
                                              className="shrink-0 px-3.5 py-2 bg-[#1E3A8A] hover:bg-[#1e40af] text-white text-[10px] font-extrabold rounded-xl uppercase transition-all cursor-pointer shadow-xs"
                                            >
                                              + Daftarkan Logbook Kelompok
                                            </button>
                                          </div>
                                        );
                                      }

                                      return (
                                        <div className="space-y-3">
                                          {peerActs.map(act => (
                                            <div key={act.id} className="bg-white p-4 rounded-2xl border border-blue-200 shadow-xs space-y-2 text-xs">
                                              <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                  <span className="text-[10px] font-extrabold text-[#1E3A8A] bg-blue-100 px-2 py-0.5 rounded-md uppercase">
                                                    {act.subject}
                                                  </span>
                                                  <p className="font-extrabold text-slate-800 uppercase">{act.name}</p>
                                                </div>
                                                <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                                                  Status Logbook: {act.status}
                                                </span>
                                              </div>

                                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                                                <div className="md:col-span-2 space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                                                  <span className="text-[10px] uppercase font-extrabold text-[#1E3A8A] block">Deskripsi Kontribusi &amp; Hasil Lapangan Kelompok:</span>
                                                  <p className="text-xs text-slate-800 font-medium leading-relaxed whitespace-pre-wrap">
                                                    {act.contributionDesc || "Belum ada rincian pengerjaan yang diisi."}
                                                  </p>
                                                  <div className="text-[10px] text-slate-600 mt-2 font-semibold bg-blue-50/80 p-2 rounded-lg border border-blue-100">
                                                    <strong className="text-[#1E3A8A]">Anggota Kelompok Terdaftar:</strong>{' '}
                                                    {act.members.split(',').map((m, mIdx) => {
                                                      const trimmed = m.trim();
                                                      const isThisPeer = trimmed.toLowerCase() === row.studentName.toLowerCase();
                                                      return (
                                                        <span key={mIdx} className={isThisPeer ? "bg-[#1E3A8A] text-white px-1.5 py-0.5 rounded-md font-extrabold mx-0.5 inline-block uppercase shadow-xs" : "mx-0.5 text-slate-700 uppercase"}>
                                                          {trimmed}
                                                        </span>
                                                      );
                                                    })}
                                                  </div>
                                                </div>

                                                {act.simulatedDocUrl && (
                                                  <div className="space-y-1 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 flex flex-col items-center justify-center text-center">
                                                    <span className="text-[10px] uppercase font-extrabold text-slate-500 block mb-1">Bukti Foto Dokumentasi Pengerjaan:</span>
                                                    <a href={act.simulatedDocUrl} target="_blank" rel="noreferrer" className="block">
                                                      <img 
                                                        src={act.simulatedDocUrl} 
                                                        alt="Bukti Pengerjaan" 
                                                        className="w-28 h-18 object-cover rounded-lg border border-slate-300 hover:scale-105 transition-all shadow-xs"
                                                        referrerPolicy="no-referrer"
                                                      />
                                                    </a>
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          ))}

                                          {peerRef && (
                                            <div className="bg-white p-4 rounded-2xl border border-sky-200 shadow-xs space-y-2 text-xs">
                                              <div className="flex items-center justify-between border-b border-sky-100 pb-2">
                                                <span className="text-[10px] font-black uppercase text-sky-800 bg-sky-50 border border-sky-200 px-2.5 py-0.5 rounded-md">
                                                  Data Refleksi Mandiri ({row.studentName})
                                                </span>
                                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                                  Telah Mengisi Refleksi
                                                </span>
                                              </div>
                                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                                                {peerRef.answers && peerRef.answers.map((ans: any, idx: number) => (
                                                  <div key={idx} className="bg-slate-50 p-2 rounded-xl border border-slate-200 text-[10px]">
                                                    <span className="font-bold text-slate-400 block uppercase">Pertanyaan {idx + 1}:</span>
                                                    <span className="font-extrabold text-[#1E3A8A]">{ans.answer || '-'}</span>
                                                  </div>
                                                ))}
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })()}

                                    <p className="text-[10px] font-bold text-[#1E3A8A] italic">
                                      💡 Petunjuk: Setelah membaca jawaban dan bukti kontribusi di atas, pilih opsi (Sangat Baik / Baik / Cukup / Kurang) pada kolom Kontribusi, Tanggung Jawab, dan Kerja Sama Tim untuk rekan ini.
                                    </p>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          )))}
                        </tbody>
                      </table>

                      {/* Control Area */}
                      <div className="bg-slate-50/80 p-4 border-t border-slate-100 flex justify-between items-center">
                        <span className="text-[10px] text-slate-400 font-bold uppercase">Anggota Kelompok Anda terdeteksi otomatis</span>
                        <button
                          onClick={handleSaveValidations}
                          className="px-6 py-2.5 bg-[#1E3A8A] hover:bg-[#1e40af] text-white font-bold rounded-xl text-xs uppercase tracking-wide cursor-pointer transition-all shadow-sm"
                        >
                          Simpan Semua Validasi
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Guru & Admin View Panel: Validations logs list */}
                {(currentUser.role === 'guru' || currentUser.role === 'admin') && (
                  <div className="space-y-6 text-left">
                    <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-bold text-[#1E3A8A] uppercase tracking-wider">Histori Seluruh Validasi Sejawat (360 Degree Peer Reviews)</h3>
                          <p className="text-xs text-slate-500">Guru dan Admin dapat memantau ulasan performa obyektif yang dituliskan antar rekan kelompok untuk mengidentifikasi dominansi atau bias labeling negatif.</p>
                        </div>
                        {lockedTeacherSubject ? (
                          <div className="px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-xl text-xs font-bold text-[#1E3A8A] shrink-0">
                            🔒 Terkunci Khusus Mapel {lockedTeacherSubject}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <label className="text-xs font-bold text-slate-600">Filter Mapel:</label>
                            <input
                              type="text"
                              value={selectedValidationSubject}
                              onChange={(e) => setSelectedValidationSubject(e.target.value.toUpperCase())}
                              placeholder="Ketik nama mapel..."
                              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-[#1E3A8A] focus:outline-none w-56 uppercase"
                            />
                          </div>
                        )}
                      </div>

                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-xs">
                          <thead className="bg-[#E3EFFC] text-[#1E3A8A]">
                            <tr>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">No</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">Pengulas (Voter)</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">Mata Pelajaran</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">Siswa Yang Dinilai</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">Kontribusi</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">Tanggung Jawab</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">Kerja Sama</th>
                              <th scope="col" className="px-5 py-3 font-bold uppercase">Catatan Kualitatif</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 bg-white">
                            {displayedValidationsForGuru.length === 0 ? (
                              <tr>
                                <td colSpan={9} className="px-4 py-8 text-center text-slate-400 font-semibold italic">Belum ada data validasi di pangkalan data untuk filter ini.</td>
                              </tr>
                            ) : (
                              displayedValidationsForGuru.map((v, i) => (
                                <tr key={v.id || i} className="hover:bg-slate-50 transition-colors">
                                  <td className="px-4 py-3 font-bold text-slate-400">{i + 1}</td>
                                  <td className="px-4 py-3 font-extrabold text-indigo-700">{v.voterName || "Siswa Anonim"}</td>
                                  <td className="px-4 py-3 font-extrabold text-[#1E3A8A] uppercase">
                                    <span className="bg-blue-50 text-[#1E3A8A] border border-blue-200 px-2 py-0.5 rounded-md text-[10px]">
                                      {v.subject || "Sosiologi"}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 font-extrabold text-slate-800 uppercase">{v.studentName}</td>
                                  <td className="px-4 py-3 font-semibold">{v.contribution}</td>
                                  <td className="px-4 py-3 font-semibold">{v.responsibility || "Baik"}</td>
                                  <td className="px-4 py-3 font-semibold">{v.cooperation || "Baik"}</td>
                                  <td className="px-5 py-3 text-slate-600 font-medium italic">"{v.notes || "-"}"</td>
                                  <td className="px-4 py-3 text-center whitespace-nowrap space-x-1">
                                    {currentUser?.role === 'admin' ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => setEditingValidation(v)}
                                          className="px-2.5 py-1 bg-[#1E3A8A] hover:bg-[#1e40af] text-white rounded-lg font-extrabold text-[10px] uppercase cursor-pointer transition-all shadow-2xs"
                                        >
                                          ✏️ Edit
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteValidation(v.id, `${v.studentName} - ${v.subject || 'Sosiologi'}`)}
                                          className="px-2.5 py-1 bg-rose-500 hover:bg-rose-600 text-white rounded-lg font-extrabold text-[10px] uppercase cursor-pointer transition-all shadow-2xs"
                                        >
                                          🗑️ Hapus
                                        </button>
                                      </>
                                    ) : (
                                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md">
                                        🔒 Jawaban Terkunci
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: REFLEKSI DIRI */}
            {activeTab === 'refleksi' && (
              <div className="space-y-6 animate-fade-in" id="section-refleksi">
                <div className="text-left space-y-1">
                  <h2 className="text-2xl font-black text-[#1E3A8A] uppercase tracking-wide">Refleksi Diri</h2>
                  <p className="text-xs text-slate-500">Ukur akuntabilitas, kejujuran, dan tingkat kepuasan pribadi atas keterlibatan kelompok Anda per mata pelajaran dan pergantian kelompok.</p>
                </div>

                {currentUser.role === 'siswa' ? (
                  <div className="space-y-6 text-left">
                    {/* Subject selection header for Reflection */}
                    <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div>
                          <label className="block text-xs font-bold text-[#1E3A8A] uppercase tracking-wider mb-1">
                            Ketik Mata Pelajaran / Sesi Kelompok Refleksi:
                          </label>
                          <p className="text-[11px] text-slate-500">
                            Anda dapat mengetik sendiri nama mata pelajaran atau kelompok tugas secara langsung.
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={selectedReflectionSubject}
                            onChange={(e) => setSelectedReflectionSubject(e.target.value.toUpperCase())}
                            placeholder="Ketik nama mata pelajaran (contoh: MATEMATIKA)..."
                            className="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A] w-full sm:w-72 uppercase"
                          />
                        </div>
                      </div>

                      {/* Current status banner */}
                      {(() => {
                        const activeSubjName = selectedReflectionSubject.trim();
                        const existingRef = reflections.find(r => 
                          r.studentName.toLowerCase() === currentUser.name.toLowerCase() &&
                          (r.subject || '').toLowerCase() === activeSubjName.toLowerCase()
                        );

                        if (existingRef) {
                          return (
                            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs text-emerald-800">
                              <span className="font-semibold">
                                ✅ Refleksi Diri untuk <strong>Mata Pelajaran: {activeSubjName}</strong> sudah pernah tersimpan pada {new Date(existingRef.updatedAt).toLocaleDateString('id-ID')}. Anda dapat memutakhirkan jawaban di bawah.
                              </span>
                              <span className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold uppercase tracking-wide">
                                Tersimpan
                              </span>
                            </div>
                          );
                        } else {
                          return (
                            <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-between text-xs text-blue-800">
                              <span className="font-semibold">
                                📝 Belum ada refleksi tersimpan untuk <strong>Mata Pelajaran: {activeSubjName || '...'}</strong>. Silakan lengkapi isian di bawah dan klik simpan.
                              </span>
                              <span className="px-2.5 py-1 bg-blue-600 text-white rounded-lg text-[10px] font-bold uppercase tracking-wide">
                                Entri Baru
                              </span>
                            </div>
                          );
                        }
                      })()}
                    </div>

                    {/* Reflection Questions Form Table */}
                    <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm text-left">
                      <div className="bg-[#1E3A8A] text-white px-6 py-3 font-bold text-xs uppercase tracking-wider flex justify-between items-center">
                        <span>Formulir Refleksi Diri — {selectedReflectionSubject || 'Ketik Mapel...'}</span>
                        <span className="text-[10px] font-normal text-blue-200">Isi dengan jujur & komunikatif</span>
                      </div>
                      <table className="min-w-full divide-y divide-slate-200 text-xs">
                        <thead className="bg-[#E3EFFC] text-[#1E3A8A]">
                          <tr>
                            <th scope="col" className="w-12 px-4 py-4 text-center font-bold uppercase tracking-wider">No</th>
                            <th scope="col" className="px-6 py-4 font-bold uppercase tracking-wider">Pertanyaan Refleksi</th>
                            <th scope="col" className="w-72 px-5 py-4 font-bold uppercase tracking-wider">Pilihan Jawaban / Deskripsi</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-slate-100">
                          {/* Question 1 */}
                          <tr className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-4 py-4 text-center font-bold text-slate-400">1</td>
                            <td className="px-6 py-4 font-bold text-slate-800 leading-relaxed">
                              Apakah saya sudah memberikan upaya maksimal dalam tugas ini, atau saya hanya mengandalkan hasil kerja teman kelompok?
                            </td>
                            <td className="px-5 py-4">
                              <select
                                value={reflectionAnswers.q1}
                                onChange={(e) => setReflectionAnswers({ ...reflectionAnswers, q1: e.target.value as any })}
                                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                              >
                                <option value="">Pilih Jawaban...</option>
                                <option value="Sangat Setuju">Sangat Setuju</option>
                                <option value="Setuju">Setuju</option>
                                <option value="Tidak Setuju">Tidak Setuju</option>
                                <option value="Sangat Tidak Setuju">Sangat Tidak Setuju</option>
                              </select>
                            </td>
                          </tr>

                          {/* Question 2 */}
                          <tr className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-4 py-4 text-center font-bold text-slate-400">2</td>
                            <td className="px-6 py-4 font-bold text-slate-800 leading-relaxed">
                              Apakah saya merasa bebas berpendapat tanpa takut dianggap 'tidak tahu apa-apa' atau diberikan julukan negatif oleh orang lain?
                            </td>
                            <td className="px-5 py-4">
                              <select
                                value={reflectionAnswers.q2}
                                onChange={(e) => setReflectionAnswers({ ...reflectionAnswers, q2: e.target.value as any })}
                                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                              >
                                <option value="">Pilih Jawaban...</option>
                                <option value="Sangat Setuju">Sangat Setuju</option>
                                <option value="Setuju">Setuju</option>
                                <option value="Tidak Setuju">Tidak Setuju</option>
                                <option value="Sangat Tidak Setuju">Sangat Tidak Setuju</option>
                              </select>
                            </td>
                          </tr>

                          {/* Question 3 */}
                          <tr className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-4 py-4 text-center font-bold text-slate-400">3</td>
                            <td className="px-6 py-4 font-bold text-slate-800 leading-relaxed">
                              Apakah saya merasa peran dan kehadiran saya dianggap penting oleh anggota kelompok yang lain?
                            </td>
                            <td className="px-5 py-4">
                              <select
                                value={reflectionAnswers.q3}
                                onChange={(e) => setReflectionAnswers({ ...reflectionAnswers, q3: e.target.value as any })}
                                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                              >
                                <option value="">Pilih Jawaban...</option>
                                <option value="Sangat Setuju">Sangat Setuju</option>
                                <option value="Setuju">Setuju</option>
                                <option value="Tidak Setuju">Tidak Setuju</option>
                                <option value="Sangat Tidak Setuju">Sangat Tidak Setuju</option>
                              </select>
                            </td>
                          </tr>

                          {/* Question 4 */}
                          <tr className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-4 py-4 text-center font-bold text-slate-400">4</td>
                            <td className="px-6 py-4 font-bold text-slate-800 leading-relaxed">
                              Adakah situasi di kelompok minggu ini yang membuatmu merasa tidak nyaman atau enggan untuk bekerja sama?
                            </td>
                            <td className="px-5 py-4">
                              <textarea
                                value={reflectionAnswers.q4}
                                onChange={(e) => setReflectionAnswers({ ...reflectionAnswers, q4: e.target.value.toUpperCase() })}
                                placeholder="Tuliskan penjelasan atau rincian situasi di sini..."
                                rows={3}
                                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#1E3A8A] placeholder:font-normal placeholder:text-slate-400 resize-y uppercase"
                              />
                            </td>
                          </tr>
                        </tbody>
                      </table>

                      {/* Submit Bar */}
                      <div className="bg-slate-50 p-4 border-t border-slate-150 flex flex-col sm:flex-row justify-between items-center gap-3">
                        <span className="text-[10px] text-slate-500 font-medium">
                          Entri ini disimpan khusus untuk mata pelajaran: <strong className="text-[#1E3A8A]">{selectedReflectionSubject || 'Mapel Belum Diketik'}</strong>
                        </span>
                        <button
                          onClick={handleSaveReflection}
                          className="px-6 py-2.5 bg-[#1E3A8A] hover:bg-[#1e40af] text-white font-bold rounded-xl text-xs uppercase tracking-wide cursor-pointer transition-all shadow-sm"
                        >
                          Simpan Refleksi [{selectedReflectionSubject || 'Mapel Belum Diketik'}]
                        </button>
                      </div>
                    </div>

                    {/* History of Saved Reflections for Student across Subjects */}
                    <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm text-left space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-[#1E3A8A] uppercase tracking-wider">Riwayat Refleksi Diri Saya per Mata Pelajaran</h3>
                          <p className="text-xs text-slate-500">Daftar semua entri refleksi diri yang telah Anda kirimkan untuk berbagai mata pelajaran dan kelompok.</p>
                        </div>
                        <span className="px-3 py-1 bg-blue-100 text-[#1E3A8A] font-bold text-xs rounded-full">
                          {reflections.filter(r => r.studentName.toLowerCase() === currentUser.name.toLowerCase()).length} Mapel Tersimpan
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-xs">
                          <thead className="bg-[#E3EFFC] text-[#1E3A8A]">
                            <tr>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">No</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">Mata Pelajaran</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">Tgl Pemutakhiran</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">Q1 (Upaya)</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">Q2 (Bebas Pendapat)</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">Q3 (Peran Penting)</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase">Q4 (Situasi Kelompok)</th>
                              <th scope="col" className="px-4 py-3 font-bold uppercase text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 bg-white">
                            {reflections.filter(r => r.studentName.toLowerCase() === currentUser.name.toLowerCase()).length === 0 ? (
                              <tr>
                                <td colSpan={8} className="px-4 py-8 text-center text-slate-400 font-semibold italic">
                                  Belum ada riwayat refleksi diri tersimpan. Silakan isi formulir di atas.
                                </td>
                              </tr>
                            ) : (
                              reflections
                                .filter(r => r.studentName.toLowerCase() === currentUser.name.toLowerCase())
                                .map((ref, idx) => {
                                  const ansMap = ref.answers.reduce((acc, cur) => {
                                    acc[cur.questionId] = cur.answer;
                                    return acc;
                                  }, {} as Record<string, string>);

                                  const subjName = ref.subject || 'Matematika';

                                  return (
                                    <tr key={ref.id || idx} className="hover:bg-slate-50 transition-colors">
                                      <td className="px-4 py-3 font-bold text-slate-400">{idx + 1}</td>
                                      <td className="px-4 py-3">
                                        <span className="px-2.5 py-1 bg-blue-50 text-[#1E3A8A] font-extrabold rounded-lg border border-blue-200">
                                          {subjName}
                                        </span>
                                      </td>
                                      <td className="px-4 py-3 font-mono text-slate-500">
                                        {new Date(ref.updatedAt).toLocaleDateString('id-ID')}
                                      </td>
                                      <td className="px-4 py-3 font-semibold text-emerald-800">{ansMap['q1'] || '-'}</td>
                                      <td className="px-4 py-3 font-semibold text-blue-800">{ansMap['q2'] || '-'}</td>
                                      <td className="px-4 py-3 font-semibold text-indigo-800">{ansMap['q3'] || '-'}</td>
                                      <td className="px-4 py-3 font-semibold text-slate-700 max-w-xs truncate" title={ansMap['q4']}>
                                        {ansMap['q4'] || '-'}
                                      </td>
                                      <td className="px-4 py-3 text-center space-x-1 whitespace-nowrap">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSelectedReflectionSubject(subjName);
                                            setIsReflectionCustomSubject(false);
                                            const el = document.getElementById('section-refleksi');
                                            if (el) el.scrollIntoView({ behavior: 'smooth' });
                                          }}
                                          className="px-2.5 py-1 bg-[#1E3A8A] hover:bg-[#1e40af] text-white rounded-lg font-bold text-[10px] uppercase cursor-pointer"
                                        >
                                          ✏️ Muat / Edit
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteReflection(ref.id, subjName)}
                                          className="px-2.5 py-1 bg-rose-500 hover:bg-rose-600 text-white rounded-lg font-bold text-[10px] uppercase cursor-pointer"
                                        >
                                          🗑️ Hapus
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ) : (
                  // Guru View
                  <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm text-left space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-[#1E3A8A] uppercase tracking-wider">Pemberkasan Refleksi Mandiri Siswa (Self-Assessments)</h3>
                        <p className="text-xs text-slate-500">Tabel berkas jawaban refleksi yang dikirimkan oleh siswa secara individual per mata pelajaran.</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-slate-600">Filter Mapel:</label>
                        {lockedTeacherSubject ? (
                          <div className="px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-xl text-xs font-bold text-[#1E3A8A]">
                            🔒 Khusus Mapel {lockedTeacherSubject}
                          </div>
                        ) : (
                          <input
                            type="text"
                            value={guruReflectionSubjectFilter === 'Semua' ? '' : guruReflectionSubjectFilter}
                            onChange={(e) => setGuruReflectionSubjectFilter(e.target.value || 'Semua')}
                            placeholder="Ketik nama mapel..."
                            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-[#1E3A8A] focus:outline-none w-56"
                          />
                        )}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-slate-200 text-xs">
                        <thead className="bg-[#E3EFFC] text-[#1E3A8A]">
                          <tr>
                            <th scope="col" className="px-4 py-3 font-bold uppercase">No</th>
                            <th scope="col" className="px-4 py-3 font-bold uppercase">Nama Siswa</th>
                            <th scope="col" className="px-4 py-3 font-bold uppercase">Mata Pelajaran</th>
                            <th scope="col" className="px-4 py-3 font-bold uppercase">Tgl Pemutakhiran</th>
                            <th scope="col" className="px-4 py-3 font-bold uppercase">Q1 (Upaya Maksimal)</th>
                            <th scope="col" className="px-4 py-3 font-bold uppercase">Q2 (Bebas Pendapat)</th>
                            <th scope="col" className="px-4 py-3 font-bold uppercase">Q3 (Peran Dianggap)</th>
                            <th scope="col" className="px-4 py-3 font-bold uppercase">Q4 (Deskripsi Situasi Kelompok)</th>
                            <th scope="col" className="px-4 py-3 font-bold uppercase text-center">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {displayedReflectionsForGuru.length === 0 ? (
                            <tr>
                              <td colSpan={9} className="px-4 py-8 text-center text-slate-400 font-semibold italic">
                                Belum ada entri refleksi tersimpan untuk filter mata pelajaran ini.
                              </td>
                            </tr>
                          ) : (
                            displayedReflectionsForGuru.map((ref, idx) => {
                                const ansMap = ref.answers.reduce((acc, cur) => {
                                  acc[cur.questionId] = cur.answer;
                                  return acc;
                                }, {} as Record<string, string>);

                                const subjName = ref.subject || 'Matematika';

                                return (
                                  <tr key={ref.id || idx} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-4 py-3 font-bold text-slate-400">{idx + 1}</td>
                                    <td className="px-4 py-3 font-extrabold text-slate-800 uppercase">{ref.studentName}</td>
                                    <td className="px-4 py-3 font-bold text-[#1E3A8A]">
                                      <span className="px-2 py-0.5 bg-blue-50 border border-blue-200 rounded-md">
                                        {subjName}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 font-mono text-slate-500">{new Date(ref.updatedAt).toLocaleDateString('id-ID')}</td>
                                    <td className="px-4 py-3 font-semibold text-emerald-800">{ansMap['q1'] || '-'}</td>
                                    <td className="px-4 py-3 font-semibold text-blue-800">{ansMap['q2'] || '-'}</td>
                                    <td className="px-4 py-3 font-semibold text-indigo-800">{ansMap['q3'] || '-'}</td>
                                    <td className="px-4 py-3 font-medium text-slate-700 max-w-xs leading-relaxed" title={ansMap['q4']}>
                                      {ansMap['q4'] || '-'}
                                    </td>
                                    <td className="px-4 py-3 text-center whitespace-nowrap space-x-1">
                                      {currentUser?.role === 'admin' ? (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => setEditingReflection(ref)}
                                            className="px-2.5 py-1 bg-[#1E3A8A] hover:bg-[#1e40af] text-white rounded-lg font-extrabold text-[10px] uppercase cursor-pointer transition-all shadow-2xs"
                                          >
                                            ✏️ Edit
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteReflection(ref.id, `${ref.studentName} - ${subjName}`)}
                                            className="px-2.5 py-1 bg-rose-500 hover:bg-rose-600 text-white rounded-lg font-extrabold text-[10px] uppercase cursor-pointer transition-all shadow-2xs"
                                          >
                                            🗑️ Hapus
                                          </button>
                                        </>
                                      ) : (
                                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md">
                                          🔒 Jawaban Terkunci
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: REKAPITULASI (REKAP AKHIR) */}
            {activeTab === 'rekap' && (
              <div className="space-y-6 animate-fade-in text-left" id="section-rekap">
                
                {/* Section Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-black text-[#1E3A8A] uppercase tracking-wide">
                      {currentUser.role === 'guru' || currentUser.role === 'admin' ? 'Rekapitulasi Kelas' : 'Rekap Personal'}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {currentUser.role === 'guru' || currentUser.role === 'admin' 
                        ? 'Analisis keterlibatan kelompok, penilaian guru per mapel, dan pendeteksian dini bias pelabelan sosial negatif (labeling).'
                        : 'Ringkasan akuntabilitas personal, skor validasi, refleksi diri, dan nilai resmi guru mata pelajaran.'}
                    </p>
                  </div>

                  {(currentUser.role === 'guru' || currentUser.role === 'admin') && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={handleExportExcel}
                        className="inline-flex items-center gap-1.5 py-2 px-3 bg-[#1E3A8A] hover:bg-[#1e40af] text-white text-xs font-bold uppercase rounded-xl shadow-sm transition-all cursor-pointer"
                        title="Unduh berkas Microsoft Excel (.xlsx) resmi dengan kolom terpisah rapi"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Ekspor Excel (.xlsx)
                      </button>
                      <button
                        onClick={handleExportPDF}
                        className="inline-flex items-center gap-1.5 py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold uppercase rounded-xl shadow-sm transition-all cursor-pointer"
                        title="Unduh Laporan PDF resmi dengan Kop Surat &amp; Tanda Tangan"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Unduh PDF Resmi
                      </button>
                      <button
                        onClick={handlePrintPDF}
                        className="inline-flex items-center gap-1.5 py-2 px-3 bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 text-xs font-bold uppercase rounded-xl transition-all cursor-pointer shadow-sm"
                        title="Cetak langsung melalui dialog cetak browser"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Cetak Laporan
                      </button>
                    </div>
                  )}
                </div>

                {/* SISWA DEDICATED REKAP PERSONAL CARD */}
                {currentUser.role === 'siswa' ? (
                  <div className="space-y-6">
                    {/* Student Identity Banner */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase text-[#1E3A8A] bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
                          Akses Siswa Mandiri &bull; Terproteksi
                        </span>
                        <h3 className="text-xl font-extrabold text-slate-900 uppercase mt-2">{currentUser.name}</h3>
                        <p className="text-xs text-slate-500 font-semibold mt-0.5">
                          NIS: {currentUser.nis || '-'} &bull; Kelas: {currentUser.kelas} &bull; Kelompok: {currentUser.kelompok || 'Belum Ditentukan'}
                        </p>
                      </div>

                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-600 max-w-xs leading-tight">
                        <span className="font-bold text-[#1E3A8A] block mb-1">🔒 Hak Akses Data CLEAR:</span>
                        Anda hanya memiliki akses ke rekapitulasi personal Anda sendiri. Data teman sekelas terisolasi secara ketat.
                      </div>
                    </div>

                    {/* Metrics Cards */}
                    {(() => {
                      const myRecap = recaps.find(r => r.studentName.toLowerCase() === currentUser.name.toLowerCase());
                      const valScore = myRecap ? myRecap.validationScore : 0;
                      const refScore = myRecap ? myRecap.reflectionScore : 0;
                      const contLevel = myRecap ? myRecap.contributionLevel : 'Belum Ada';
                      const finStatus = myRecap ? myRecap.finalStatus : 'Belum Lengkap';

                      return (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Skor Validasi Teman Kelompok</span>
                            <p className="text-2xl font-black text-[#1E3A8A]">{valScore > 0 ? `${valScore}%` : 'Belum Ada'}</p>
                            <p className="text-[11px] text-slate-500 font-medium">Ulasan dari teman kelompok</p>
                          </div>

                          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Status Refleksi Diri</span>
                            <p className="text-xl font-black text-indigo-600">
                              {reflections.some(r => r.studentName.toLowerCase() === currentUser.name.toLowerCase()) ? 'Sudah Diisi' : 'Belum Diisi'}
                            </p>
                            <p className="text-[11px] text-slate-500 font-medium">Rekap 4 pertanyaan mandiri</p>
                          </div>

                          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Tingkat Kontribusi</span>
                            <p className="text-lg font-extrabold text-emerald-600">{contLevel}</p>
                            <p className="text-[11px] text-slate-500 font-medium">Kategori keaktifan kelompok</p>
                          </div>

                          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Status Kelengkapan</span>
                            <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${finStatus === 'Selesai' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                              {finStatus}
                            </span>
                            <p className="text-[11px] text-slate-500 font-medium mt-1">Status berkas mingguan</p>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Rekapitulasi Per Mata Pelajaran (Per Mapel Breakdown) */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-5 text-left">
                      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-slate-100 pb-3">
                        <div>
                          <h3 className="text-sm font-extrabold text-[#1E3A8A] uppercase tracking-wider flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-[#1E3A8A]" /> Rekapitulasi &amp; Kelompok Per Mata Pelajaran
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Rincian kelompok, anggota kelompok, ulasan validasi teman, serta nilai resmi guru sesuai mata pelajaran.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-500">Filter Mapel:</span>
                          <input
                            type="text"
                            value={selectedRecapSubjectFilter === 'Semua' ? '' : selectedRecapSubjectFilter}
                            onChange={(e) => setSelectedRecapSubjectFilter(e.target.value || 'Semua')}
                            placeholder="Ketik nama mapel..."
                            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-[#1E3A8A] focus:outline-none focus:ring-1 focus:ring-[#1E3A8A] w-52"
                          />
                        </div>
                      </div>

                      {selectedRecapSubjectFilter === 'Semua' && activeUsedSubjects.length === 0 ? (
                        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-8 text-center space-y-2">
                          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
                          <h4 className="text-sm font-bold text-slate-700 uppercase">Belum Ada Mata Pelajaran Yang Didaftarkan</h4>
                          <p className="text-xs text-slate-500 max-w-md mx-auto">
                            Rincian rekapitulasi hanya akan menampilkan mata pelajaran yang aktif digunakan di web ini. Silakan buat atau daftarkan kelompok di menu <b>Kegiatan Berkelompok</b> untuk memulai.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {(selectedRecapSubjectFilter !== 'Semua' && selectedRecapSubjectFilter.trim() !== ''
                            ? (activeUsedSubjects.filter(s => s.toLowerCase().includes(selectedRecapSubjectFilter.trim().toLowerCase())).length > 0
                                ? activeUsedSubjects.filter(s => s.toLowerCase().includes(selectedRecapSubjectFilter.trim().toLowerCase()))
                                : [selectedRecapSubjectFilter.trim()])
                            : activeUsedSubjects
                          ).map(subj => {
                          const groupForSubj = activities.find(act =>
                            act.subject && act.subject.toLowerCase() === subj.toLowerCase() &&
                            act.members && act.members.toLowerCase().includes(currentUser.name.toLowerCase())
                          );

                          const teacherEvalForSubj = teacherEvaluations.find(e =>
                            e.studentName.toLowerCase() === currentUser.name.toLowerCase() &&
                            e.subject.toLowerCase() === subj.toLowerCase()
                          );

                          const validationsForSubj = validations.filter(v =>
                            v.studentName.toLowerCase() === currentUser.name.toLowerCase() &&
                            (v.subject ? v.subject.toLowerCase() === subj.toLowerCase() : true)
                          );

                          return (
                            <div key={subj} className="p-5 bg-slate-50/70 rounded-2xl border border-slate-200 space-y-3 relative hover:border-blue-300 transition-all">
                              <div className="flex justify-between items-start border-b border-slate-200/80 pb-2.5">
                                <div>
                                  <span className="text-[10px] font-extrabold text-[#1E3A8A] uppercase tracking-wider bg-blue-100/80 px-2.5 py-0.5 rounded-md">
                                    {subj}
                                  </span>
                                  <h4 className="text-sm font-black text-slate-800 mt-1 uppercase">
                                    {groupForSubj ? groupForSubj.name : 'Belum Ada Kelompok Terdaftar'}
                                  </h4>
                                </div>
                                {teacherEvalForSubj ? (
                                  <span className="text-xs font-black text-emerald-800 bg-emerald-100 border border-emerald-200 px-3 py-1 rounded-xl">
                                    Nilai Guru: {teacherEvalForSubj.grade}/100
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-lg">
                                    Belum Dinilai Guru
                                  </span>
                                )}
                              </div>

                              <div className="text-xs space-y-2">
                                <div>
                                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Anggota Kelompok ({subj}):</span>
                                  <p className="text-slate-700 font-semibold text-xs mt-0.5">
                                    {groupForSubj ? groupForSubj.members : <span className="text-slate-400 italic">Dapat didaftarkan di menu "Kegiatan Berkelompok"</span>}
                                  </p>
                                </div>

                                <div>
                                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Ulasan Validasi Teman Kelompok ({validationsForSubj.length}):</span>
                                  {validationsForSubj.length > 0 ? (
                                    <div className="mt-1 space-y-1">
                                      {validationsForSubj.map((v, vIdx) => (
                                        <div key={vIdx} className="bg-white p-2 rounded-xl border border-slate-200 text-[11px] flex justify-between items-center">
                                          <div>
                                            <span className="font-bold text-[#1E3A8A]">{v.voterName || 'Teman Kelompok'}: </span>
                                            <span className="text-slate-600 italic">"{v.notes || 'Pengerjaan baik'}"</span>
                                          </div>
                                          <span className="text-[9px] font-extrabold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-100">
                                            {v.contribution || 'Sangat Baik'}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-slate-400 italic text-[11px] mt-0.5">Belum ada masukan validasi untuk mapel ini.</p>
                                  )}
                                </div>

                                {teacherEvalForSubj && (
                                  <div className="bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-200/80 text-[11px] text-emerald-900 space-y-0.5">
                                    <div className="flex justify-between items-center">
                                      <span className="font-bold text-[10px] uppercase text-emerald-800">Evaluasi Guru ({teacherEvalForSubj.teacherName}):</span>
                                      <span className="text-[10px] text-emerald-700 font-mono">{new Date(teacherEvalForSubj.updatedAt).toLocaleDateString('id-ID')}</span>
                                    </div>
                                    <p className="italic font-medium">"{teacherEvalForSubj.notes || 'Berkontribusi aktif dalam kelompok.'}"</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      )}
                    </div>

                    {/* Official Teacher Evaluation Section */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <h3 className="text-sm font-extrabold text-[#1E3A8A] uppercase tracking-wider flex items-center gap-2">
                          <Award className="w-4 h-4 text-emerald-600" /> Penilaian &amp; Evaluasi Resmi Guru Mata Pelajaran
                        </h3>
                        <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 font-extrabold px-2.5 py-0.5 rounded-full">
                          Verifikasi Guru SMAN 3 Malang
                        </span>
                      </div>

                      {teacherEvaluations.filter(e => e.studentName.toLowerCase() === currentUser.name.toLowerCase()).length === 0 ? (
                        <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-center text-slate-500 text-xs italic">
                          Belum ada penilaian resmi yang diinput oleh Guru Pembina Mata Pelajaran untuk Anda minggu ini.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {teacherEvaluations.filter(e => e.studentName.toLowerCase() === currentUser.name.toLowerCase()).map((ev, idx) => (
                            <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                              <div className="flex justify-between items-center">
                                <span className="font-extrabold text-[#1E3A8A] uppercase">{ev.subject}</span>
                                <span className="text-sm font-black text-emerald-700 bg-emerald-100 px-3 py-1 rounded-xl">
                                  {ev.grade} / 100
                                </span>
                              </div>
                              <p className="text-slate-700 font-medium leading-relaxed italic">
                                "{ev.notes || "Siswa berkontribusi aktif dan mengikuti arahan proyek kelompok."}"
                              </p>
                              <div className="text-[10px] text-slate-400 font-bold flex justify-between pt-1 border-t border-slate-200/60">
                                <span>Penilai: {ev.teacherName}</span>
                                <span>Tgl: {new Date(ev.updatedAt).toLocaleDateString('id-ID')}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Validasi Diri Feedback List */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                      <h3 className="text-sm font-extrabold text-[#1E3A8A] uppercase tracking-wider flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-blue-600" /> Ulasan Validasi Diri dari Teman Kelompok
                      </h3>

                      {validations.filter(v => v.studentName.toLowerCase() === currentUser.name.toLowerCase()).length === 0 ? (
                        <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-center text-slate-500 text-xs italic">
                          Belum ada masukan validasi kualitatif dari teman sekelompok Anda.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {validations.filter(v => v.studentName.toLowerCase() === currentUser.name.toLowerCase()).map((v, idx) => (
                            <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1 text-xs">
                              <div className="flex justify-between items-center">
                                <span className="font-bold text-[#1E3A8A]">Oleh: {v.voterName || "Rekan Kelompok"}</span>
                                <span className="font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px]">
                                  Kontribusi: {v.contribution} &bull; Kerja Sama: {v.cooperation}
                                </span>
                              </div>
                              <p className="text-slate-700 font-medium italic mt-1">"{v.notes || "Catatan positif pengerjaan kelompok."}"</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* GURU & ADMIN CLASS REKAPITULASI VIEW */
                  <div className="space-y-6">

                {/* Search & Filter bar for GURU & ADMIN */}
                {(currentUser.role === 'guru' || currentUser.role === 'admin') && (
                  <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
                    
                    {/* Search name filter */}
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input 
                        type="text" 
                        value={guruSearchName}
                        onChange={(e) => setGuruSearchName(e.target.value)}
                        placeholder="Cari nama lengkap siswa..."
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                      />
                    </div>

                    {/* Group/Kelompok Filter */}
                    <div className="flex items-center gap-2">
                      <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <select
                        value={guruFilterKelompok}
                        onChange={(e) => setGuruFilterKelompok(e.target.value)}
                        className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none"
                      >
                        <option value="Semua">Semua Kelompok</option>
                        {Array.from(new Set(recaps.map(r => r.kelompok).filter(k => k && k !== '-'))).sort().map(kel => (
                          <option key={kel} value={kel}>{kel}</option>
                        ))}
                      </select>
                    </div>

                    {/* Subject/Mata Pelajaran Filter */}
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      {lockedTeacherSubject ? (
                        <div className="px-3 py-2 bg-blue-50 border border-blue-200 rounded-xl text-xs font-bold text-[#1E3A8A]">
                          🔒 Khusus Mapel {lockedTeacherSubject}
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={guruFilterSubject === 'Semua' ? '' : guruFilterSubject}
                          onChange={(e) => setGuruFilterSubject(e.target.value || 'Semua')}
                          placeholder="Ketik nama mapel..."
                          className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none w-48"
                        />
                      )}
                    </div>

                    {/* Reset Button */}
                    {(guruSearchName || guruFilterKelompok !== 'Semua' || guruFilterSubject !== 'Semua') && (
                      <button
                        onClick={() => {
                          setGuruSearchName('');
                          setGuruFilterKelompok('Semua');
                          setGuruFilterSubject('Semua');
                        }}
                        className="text-xs font-extrabold text-[#1E3A8A] hover:underline cursor-pointer"
                      >
                        Reset Filter
                      </button>
                    )}
                  </div>
                )}

                {/* Primary Rekapitulasi Table */}
                <div className="overflow-x-auto bg-white rounded-3xl border border-slate-200 shadow-sm">
                  <table className="min-w-full divide-y divide-slate-200 text-xs">
                    <thead className="bg-[#E3EFFC] text-[#1E3A8A]">
                      <tr>
                        <th scope="col" className="w-12 px-4 py-3.5 text-center font-bold uppercase tracking-wider">No</th>
                        <th scope="col" className="px-5 py-3.5 font-bold uppercase tracking-wider">Siswa (Kelas XII-A)</th>
                        <th scope="col" className="px-4 py-3.5 font-bold uppercase tracking-wider">NIS</th>
                        <th scope="col" className="px-4 py-3.5 font-bold uppercase tracking-wider">Kelompok</th>
                        <th scope="col" className="px-4 py-3.5 text-center font-bold uppercase tracking-wider">Skor Validasi (%)</th>
                        <th scope="col" className="px-4 py-3.5 text-center font-bold uppercase tracking-wider">Skor Refleksi (%)</th>
                        <th scope="col" className="px-4 py-3.5 text-center font-bold uppercase tracking-wider">Tingkat Kontribusi</th>
                        <th scope="col" className="px-4 py-3.5 text-center font-bold uppercase tracking-wider">Status Isian</th>
                        <th scope="col" className="px-5 py-3.5 text-center font-bold uppercase tracking-wider">Indikasi Masalah</th>
                        {(currentUser.role === 'guru' || currentUser.role === 'admin') && (
                          <th scope="col" className="w-20 px-3 py-3.5 text-center font-bold uppercase">Detail</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-100">
                      {filteredRecaps.length === 0 ? (
                        <tr>
                          <td colSpan={(currentUser.role === 'guru' || currentUser.role === 'admin') ? 10 : 9} className="px-6 py-12 text-center text-slate-400 font-semibold italic">
                            Belum ada entri data rekap terkalkulasi untuk pencarian/filter ini.
                          </td>
                        </tr>
                      ) : (
                        filteredRecaps.map((row, idx) => {
                          // Standardize status
                          const isProblematic = row.finalStatus === 'Belum Lengkap' || row.validationScore < 60;
                          
                          // Convert raw score to representative levels
                          let valStatus = 'Kurang';
                          if (row.validationScore >= 80) valStatus = 'Tinggi';
                          else if (row.validationScore >= 55) valStatus = 'Sedang';

                          let refStatus = 'Kurang';
                          if (row.reflectionScore >= 80) refStatus = 'Tinggi (Aktif)';
                          else if (row.reflectionScore >= 55) refStatus = 'Sedang';

                          // Standardize Indikasi Masalah based dynamically on filled validation and reflection scores
                          let problemStatus = 'Kolaboratif';
                          if (row.validationScore > 0 && row.reflectionScore > 0) {
                            if (row.validationScore < 55 && row.reflectionScore >= 70) {
                              problemStatus = 'Terindikasi Labelling Negatif';
                            } else if (row.validationScore < 55) {
                              problemStatus = 'Terindikasi Kurang Aktif';
                            }
                          } else if (row.validationScore > 0 && row.validationScore < 55) {
                            problemStatus = 'Terindikasi Kurang Aktif';
                          } else if (row.finalStatus === 'Belum Lengkap' || (row.validationScore === 0 && row.reflectionScore === 0)) {
                            problemStatus = 'Data Belum Lengkap';
                          }

                          return (
                            <React.Fragment key={row.id}>
                              <tr className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-4 py-3.5 text-center font-bold text-slate-400">{idx + 1}</td>
                                <td className="px-5 py-3.5 font-extrabold text-[#1E3A8A] uppercase whitespace-nowrap">{row.studentName}</td>
                                <td className="px-4 py-3.5 font-mono text-slate-500 font-bold">{row.nis || "-"}</td>
                                <td className="px-4 py-3.5 font-semibold text-slate-600">{row.kelompok || "-"}</td>
                                
                                {/* Peer validation score */}
                                <td className="px-4 py-3.5 text-center font-bold text-slate-800">
                                  {row.validationScore > 0 ? `${row.validationScore}%` : '-'}
                                </td>

                                {/* Self reflection score */}
                                <td className="px-4 py-3.5 text-center font-bold text-slate-800">
                                  {row.reflectionScore > 0 ? `${row.reflectionScore}%` : '-'}
                                </td>

                                {/* Contribution level */}
                                <td className="px-4 py-3.5 text-center">
                                  <span className={`inline-flex px-2.5 py-0.5 text-[10px] font-bold rounded-full ${
                                    row.contributionLevel === 'Sangat Tinggi' || row.contributionLevel === 'Tinggi'
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                                  }`}>
                                    {row.contributionLevel}
                                  </span>
                                </td>

                                {/* Isian Status */}
                                <td className="px-4 py-3.5 text-center">
                                  <span className={`inline-flex px-2.5 py-0.5 text-[10px] font-bold rounded-full ${
                                    row.finalStatus === 'Selesai'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}>
                                    {row.finalStatus}
                                  </span>
                                </td>

                                {/* Indikasi Masalah label */}
                                <td className="px-5 py-3.5 text-center">
                                  <span className={`inline-flex px-3 py-1 text-[10px] font-extrabold rounded-xl border ${
                                    problemStatus === 'Kolaboratif'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : problemStatus === 'Terindikasi Labelling Negatif'
                                      ? 'bg-rose-50 text-rose-800 border-rose-300 shadow-sm animate-pulse'
                                      : 'bg-slate-100 text-slate-600 border-slate-200'
                                  }`}>
                                    {problemStatus}
                                  </span>
                                </td>

                                {/* Expand detail trigger for GURU & ADMIN */}
                                {(currentUser.role === 'guru' || currentUser.role === 'admin') && (
                                  <td className="px-3 py-3.5 text-center">
                                    <button
                                      onClick={() => {
                                        setSelectedStudentDetail(
                                          selectedStudentDetail === row.studentName ? null : row.studentName
                                        );
                                      }}
                                      className="p-1 text-slate-400 hover:text-[#1E3A8A] transition-colors cursor-pointer"
                                      title="Lihat Rincian Analitik"
                                    >
                                      <Eye className="w-4 h-4 mx-auto" />
                                    </button>
                                  </td>
                                )}
                              </tr>

                              {/* Interactive Expanded Detail & Grading Row */}
                              {(currentUser.role === 'guru' || currentUser.role === 'admin') && selectedStudentDetail === row.studentName && (
                                <tr>
                                  <td colSpan={10} className="bg-[#F8FAFC] p-6 border-y border-slate-200 text-left space-y-5">
                                    
                                    {/* Teacher Evaluation & Grading Box */}
                                    <div className="bg-white p-5 rounded-2xl border border-blue-200 shadow-sm space-y-4">
                                      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                                        <h4 className="text-xs font-bold text-[#1E3A8A] uppercase tracking-wider flex items-center gap-2">
                                          <Award className="w-4 h-4 text-emerald-600" /> Form Penilaian &amp; Evaluasi Guru Mapel: <span className="text-slate-900 font-extrabold">{row.studentName}</span>
                                        </h4>
                                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-2.5 py-0.5 rounded-full">
                                          Akses Penilai Guru ({currentUser.name})
                                        </span>
                                      </div>

                                      {/* Existing Teacher Grades for this Student */}
                                      {row.teacherEvaluations && row.teacherEvaluations.length > 0 ? (
                                        <div className="space-y-2 text-[11px]">
                                          <span className="font-bold text-slate-600 uppercase text-[10px] block">Nilai Terinput Sebelumnya:</span>
                                          {row.teacherEvaluations.map((ev, evIdx) => (
                                            <div key={evIdx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                              <div>
                                                <span className="font-extrabold text-[#1E3A8A] uppercase">{ev.subject}</span>
                                                <span className="text-slate-500 text-[10px] ml-2">(Penilai: {ev.teacherName})</span>
                                                <p className="text-slate-700 font-medium italic mt-0.5">"{ev.notes || "Siswa berkontribusi baik dalam pembelajaran kelompok."}"</p>
                                              </div>
                                              <div className="text-right shrink-0 flex items-center gap-2">
                                                <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-3 py-1 rounded-lg">
                                                  Nilai: {ev.grade} / 100
                                                </span>
                                                <button
                                                  type="button"
                                                  onClick={() => setEditingTeacherEval(ev)}
                                                  className="px-2 py-1 bg-[#1E3A8A] hover:bg-[#1e40af] text-white rounded-lg font-extrabold text-[10px] uppercase cursor-pointer transition-all shadow-2xs"
                                                >
                                                  ✏️ Edit
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => handleDeleteTeacherEvaluation(ev.id, row.studentName)}
                                                  className="px-2 py-1 bg-rose-500 hover:bg-rose-600 text-white rounded-lg font-extrabold text-[10px] uppercase cursor-pointer transition-all shadow-2xs"
                                                >
                                                  🗑️ Hapus
                                                </button>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      ) : (
                                        <p className="text-xs text-slate-400 italic">Belum ada nilai resmi terdaftar dari Guru Mapel untuk siswa ini.</p>
                                      )}

                                      {/* Form Inputs for Grading */}
                                      <div className="bg-blue-50/70 p-4 rounded-xl border border-blue-200/80 space-y-3">
                                        <p className="text-xs font-extrabold text-[#1E3A8A] uppercase tracking-wider">Input / Perbarui Penilaian Guru:</p>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                          <div>
                                            <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Mata Pelajaran</label>
                                            {lockedTeacherSubject ? (
                                              <input
                                                id={`subject-${row.id}`}
                                                type="text"
                                                value={lockedTeacherSubject}
                                                readOnly
                                                className="w-full p-2 bg-slate-100 border border-slate-300 rounded-lg text-xs font-bold text-[#1E3A8A] focus:outline-none cursor-not-allowed uppercase"
                                              />
                                            ) : (
                                              <input
                                                id={`subject-${row.id}`}
                                                type="text"
                                                defaultValue={currentUser.name.includes("LANTIP") ? "BK" : "Sosiologi"}
                                                placeholder="Ketik mata pelajaran (contoh: Sosiologi, BK)..."
                                                className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                                              />
                                            )}
                                          </div>

                                          <div>
                                            <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Nilai Akhir (0 - 100)</label>
                                            <input
                                              id={`grade-${row.id}`}
                                              type="number"
                                              min={0}
                                              max={100}
                                              placeholder="Misal: 88"
                                              className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                                            />
                                          </div>

                                          <div className="sm:col-span-1 flex items-end">
                                            <button
                                              onClick={() => {
                                                const subjEl = document.getElementById(`subject-${row.id}`) as HTMLInputElement;
                                                const gradeEl = document.getElementById(`grade-${row.id}`) as HTMLInputElement;
                                                const notesEl = document.getElementById(`notes-${row.id}`) as HTMLInputElement;
                                                
                                                const subj = subjEl?.value.trim() || "";
                                                const gr = Number(gradeEl?.value);
                                                const nt = notesEl?.value || "";

                                                if (!subj) {
                                                  triggerToast("Harap masukkan nama mata pelajaran!", "error");
                                                  return;
                                                }

                                                if (isNaN(gr) || gr < 0 || gr > 100) {
                                                  triggerToast("Harap masukkan nilai numerik valid antara 0 - 100!", "error");
                                                  return;
                                                }
                                                handleSaveTeacherEvaluation(row.studentName, subj, gr, nt);
                                              }}
                                              className="w-full py-2 px-3 bg-[#1E3A8A] hover:bg-[#1e40af] text-white font-extrabold text-xs uppercase rounded-lg shadow-sm transition-all cursor-pointer"
                                            >
                                              Simpan Nilai Guru
                                            </button>
                                          </div>
                                        </div>

                                        <div>
                                          <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Catatan &amp; Evaluasi Kuantitatif Guru</label>
                                          <input
                                            id={`notes-${row.id}`}
                                            type="text"
                                            placeholder="Tuliskan ulasan apresiasi keaktifan, pencapaian, atau catatan bimbingan..."
                                            className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                                          />
                                        </div>
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                      
                                      {/* Left side: Reflection Answers details */}
                                      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                                        <h4 className="text-xs font-bold text-[#1E3A8A] uppercase tracking-wider flex items-center gap-1.5">
                                          <RefreshCw className="w-4 h-4" /> Kepatuhan Refleksi Mandiri
                                        </h4>
                                        <div className="space-y-2 text-[11px]">
                                          {reflections.find(r => r.studentName.toLowerCase() === row.studentName.toLowerCase() && (!lockedTeacherSubject || (r.subject || '').toLowerCase() === lockedTeacherSubject.toLowerCase()))?.answers?.map((ans, aIdx) => (
                                            <div key={aIdx} className="p-2 bg-slate-50 rounded-lg">
                                              <p className="font-bold text-slate-700">{ans.questionText}</p>
                                              <p className="font-semibold text-indigo-700 mt-0.5">Jawaban: {ans.answer} &bull; Nilai: {ans.score || 0}%</p>
                                            </div>
                                          )) || (
                                            <p className="text-slate-400 italic font-medium">Siswa belum mengirimkan isian Refleksi Diri minggu ini.</p>
                                          )}
                                        </div>
                                      </div>

                                      {/* Right side: Validations details received from group mates */}
                                      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                                        <h4 className="text-xs font-bold text-[#1E3A8A] uppercase tracking-wider flex items-center gap-1.5">
                                          <CheckCircle2 className="w-4 h-4" /> Penilaian Sejawat (Peer Reviews)
                                        </h4>
                                        <div className="space-y-2 text-[11px]">
                                          {validations.filter(v => v.studentName.toLowerCase() === row.studentName.toLowerCase() && (!lockedTeacherSubject || (v.subject || '').toLowerCase() === lockedTeacherSubject.toLowerCase())).map((v, vIdx) => (
                                            <div key={vIdx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                                              <div className="flex justify-between items-center gap-2">
                                                <span className="font-extrabold text-slate-800">Oleh: {v.voterName || "Siswa Anonim"}</span>
                                                <span className="font-extrabold text-[#1E3A8A] text-[10px] bg-blue-100 px-2 py-0.5 rounded-md uppercase shrink-0">Mapel: {v.subject || "Sosiologi"}</span>
                                              </div>
                                              <div className="flex flex-wrap gap-x-3 text-[10px] text-slate-600 font-medium">
                                                <span>Kontribusi: <strong className="text-emerald-700">{v.contribution}</strong></span>
                                                <span>Tanggung Jawab: <strong className="text-slate-800">{v.responsibility || 'Baik'}</strong></span>
                                                <span>Kerja Sama: <strong className="text-slate-800">{v.cooperation || 'Baik'}</strong></span>
                                              </div>
                                              <p className="text-slate-600 font-medium italic mt-0.5 text-[10px]">Catatan: "{v.notes || "Tidak ada catatan kualitatif."}"</p>
                                            </div>
                                          )).length === 0 && (
                                            <p className="text-slate-400 italic font-medium">Belum menerima validasi kualitatif dari rekan satu kelompok.</p>
                                          )}
                                        </div>
                                      </div>

                                    </div>

                                    {/* Labelling detection analysis helper */}
                                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-[11px] leading-relaxed text-slate-700 flex items-start gap-2">
                                      <Info className="w-4 h-4 text-[#1E3A8A] shrink-0 mt-0.5" />
                                      <div>
                                        <span className="font-bold text-[#1E3A8A]">Ulasan Analitik CLEAR:</span>
                                        {problemStatus === 'Terindikasi Labelling Negatif' ? (
                                          <p className="mt-0.5">
                                            Siswa ini mengalami **Labelling Negatif**. Ada bias sosial di mana rekan kelompok menilainya "Rendah", tetapi siswa merasa berkontribusi penuh secara reflektif. Penyelidikan kualitatif dan intervensi tatap muka oleh Wali Kelas/Guru Penilai direkomendasikan untuk memecah label negatif tersebut.
                                          </p>
                                        ) : (
                                          <p className="mt-0.5">
                                            Skor akuntabilitas siswa ini sejalan. Tidak terindikasi dominansi atau bias labeling sosial negatif dalam pengerjaan proyek kelompok.
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Additional brief explanation helper */}
                <div className="p-5 bg-white rounded-3xl border border-slate-200 text-xs text-slate-500 leading-relaxed max-w-3xl space-y-2">
                  <h4 className="font-bold text-slate-700 flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-[#1E3A8A]" /> Logika Penegakan Keadilan CLEAR:
                  </h4>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      <strong className="text-slate-800">Indikasi Labelling Negatif</strong>: Terdeteksi apabila seorang siswa (misal, Carissa Gonayasa) dinilai berkontribusi rendah oleh rekan setimnya (karena prasangka/label sosial), namun secara pribadi merasa berkontribusi aktif secara tertulis dalam refleksi mandiri.
                    </li>
                    <li>
                      <strong className="text-slate-800">Koreksi Transparansi Nilai</strong>: Guru dapat mengabaikan penilaian sejawat yang bias/berdasarkan kebencian pribadi dan memberikan intervensi pembinaan yang didukung bukti kualitatif berkas CLEAR.
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}

          </main>
        </div>
      )}

      {/* Confirmation Modal (Replaces window.confirm for iframe reliability) */}
      {confirmModal && confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4 text-left">
            <div className="flex items-center gap-3 text-amber-600">
              <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">{confirmModal.title}</h3>
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Konfirmasi Tindakan</p>
              </div>
            </div>
            <p className="text-xs font-semibold text-slate-600 leading-relaxed">{confirmModal.message}</p>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl uppercase transition-all cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const act = confirmModal.action;
                  setConfirmModal(null);
                  act();
                }}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl uppercase shadow-md transition-all cursor-pointer"
              >
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Settings Modal */}
      {isAdminSettingsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-left overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-[#1E3A8A]">
                <Settings className="w-5 h-5 text-[#1E3A8A]" />
                <h3 className="text-sm font-black uppercase tracking-wider">Pengaturan Teks &amp; Branding Sistem</h3>
              </div>
              <button
                onClick={() => setIsAdminSettingsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Judul Utama Aplikasi</label>
                <input
                  type="text"
                  value={systemSettings.systemTitle}
                  onChange={(e) => setSystemSettings({ ...systemSettings, systemTitle: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-[#1E3A8A]"
                  placeholder="Contoh: CLEAR"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Sub-judul / Tagline Sistem</label>
                <textarea
                  rows={2}
                  value={systemSettings.systemSubtitle}
                  onChange={(e) => setSystemSettings({ ...systemSettings, systemSubtitle: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800"
                  placeholder="Contoh: Collaborative Logbook for Evaluation and Anti-Labelling Reform"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Pesan Pengumuman Header (Opsional)</label>
                <textarea
                  rows={2}
                  value={systemSettings.announcement}
                  onChange={(e) => setSystemSettings({ ...systemSettings, announcement: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800"
                  placeholder="Ketik pengumuman atau catatan khusus untuk seluruh pengguna..."
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsAdminSettingsModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl uppercase transition-all cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleSaveSettings(systemSettings)}
                className="px-5 py-2 bg-[#1E3A8A] hover:bg-[#1e40af] text-white text-xs font-bold rounded-xl uppercase shadow-md transition-all cursor-pointer"
              >
                Simpan Pengaturan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Reset Data Modal */}
      {isAdminResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-rose-600">
                <RotateCcw className="w-5 h-5 text-rose-600" />
                <h3 className="text-sm font-black uppercase tracking-wider">Reset Data Massal Admin</h3>
              </div>
              <button
                onClick={() => setIsAdminResetModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Pilih entri data yang ingin Anda hapus atau kosongkan secara spesifik. Tindakan ini tidak dapat dibatalkan.
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleAdminReset('activities')}
                className="w-full p-3 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-xl text-xs font-extrabold text-slate-800 hover:text-rose-700 flex items-center justify-between transition-all cursor-pointer"
              >
                <span>🗑️ Kosongkan Data Kegiatan Kelompok</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => handleAdminReset('validations')}
                className="w-full p-3 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-xl text-xs font-extrabold text-slate-800 hover:text-rose-700 flex items-center justify-between transition-all cursor-pointer"
              >
                <span>🗑️ Kosongkan Data Validasi Teman</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => handleAdminReset('reflections')}
                className="w-full p-3 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-xl text-xs font-extrabold text-slate-800 hover:text-rose-700 flex items-center justify-between transition-all cursor-pointer"
              >
                <span>🗑️ Kosongkan Data Refleksi Diri</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => handleAdminReset('teacherEvaluations')}
                className="w-full p-3 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-xl text-xs font-extrabold text-slate-800 hover:text-rose-700 flex items-center justify-between transition-all cursor-pointer"
              >
                <span>🗑️ Kosongkan Data Penilaian Guru</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => handleAdminReset('all')}
                className="w-full p-3.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-between shadow-md transition-all cursor-pointer mt-3"
              >
                <span>⚠️ RESET SELURUH PANGKALAN DATA (ALL)</span>
                <RotateCcw className="w-4 h-4 text-white" />
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsAdminResetModalOpen(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl uppercase cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Validation Modal */}
      {editingValidation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-left overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-[#1E3A8A] uppercase tracking-wider">✏️ Edit Data Validasi Teman</h3>
              <button onClick={() => setEditingValidation(null)} className="text-slate-400 font-bold text-lg cursor-pointer">&times;</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Pengulas (Voter)</label>
                <input
                  type="text"
                  value={editingValidation.voterName || ''}
                  onChange={(e) => setEditingValidation({ ...editingValidation, voterName: e.target.value.toUpperCase() })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 uppercase"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Siswa Yang Dinilai</label>
                <input
                  type="text"
                  value={editingValidation.studentName || ''}
                  onChange={(e) => setEditingValidation({ ...editingValidation, studentName: e.target.value.toUpperCase() })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 uppercase"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Mata Pelajaran</label>
                <input
                  type="text"
                  value={editingValidation.subject || ''}
                  onChange={(e) => setEditingValidation({ ...editingValidation, subject: e.target.value.toUpperCase() })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-[#1E3A8A] uppercase"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Kontribusi</label>
                  <select
                    value={editingValidation.contribution || 'Baik'}
                    onChange={(e) => setEditingValidation({ ...editingValidation, contribution: e.target.value as any })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  >
                    <option value="Sangat Baik">Sangat Baik</option>
                    <option value="Baik">Baik</option>
                    <option value="Cukup">Cukup</option>
                    <option value="Kurang">Kurang</option>
                    <option value="Sangat Kurang">Sangat Kurang</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Tanggung Jawab</label>
                  <select
                    value={editingValidation.responsibility || 'Baik'}
                    onChange={(e) => setEditingValidation({ ...editingValidation, responsibility: e.target.value as any })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  >
                    <option value="Sangat Baik">Sangat Baik</option>
                    <option value="Baik">Baik</option>
                    <option value="Cukup">Cukup</option>
                    <option value="Kurang">Kurang</option>
                    <option value="Sangat Kurang">Sangat Kurang</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Kerja Sama</label>
                  <select
                    value={editingValidation.cooperation || 'Baik'}
                    onChange={(e) => setEditingValidation({ ...editingValidation, cooperation: e.target.value as any })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  >
                    <option value="Sangat Baik">Sangat Baik</option>
                    <option value="Baik">Baik</option>
                    <option value="Cukup">Cukup</option>
                    <option value="Kurang">Kurang</option>
                    <option value="Sangat Kurang">Sangat Kurang</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Catatan Kualitatif</label>
                <textarea
                  rows={3}
                  value={editingValidation.notes || ''}
                  onChange={(e) => setEditingValidation({ ...editingValidation, notes: e.target.value.toUpperCase() })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 uppercase"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingValidation(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl uppercase cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveEditValidation}
                className="px-5 py-2 bg-[#1E3A8A] hover:bg-[#1e40af] text-white text-xs font-bold rounded-xl uppercase shadow-md cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Reflection Modal */}
      {editingReflection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-left overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-[#1E3A8A] uppercase tracking-wider">✏️ Edit Data Refleksi Diri</h3>
              <button onClick={() => setEditingReflection(null)} className="text-slate-400 font-bold text-lg cursor-pointer">&times;</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Nama Siswa</label>
                <input
                  type="text"
                  value={editingReflection.studentName || ''}
                  onChange={(e) => setEditingReflection({ ...editingReflection, studentName: e.target.value.toUpperCase() })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 uppercase"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Mata Pelajaran</label>
                <input
                  type="text"
                  value={editingReflection.subject || ''}
                  onChange={(e) => setEditingReflection({ ...editingReflection, subject: e.target.value.toUpperCase() })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-[#1E3A8A] uppercase"
                />
              </div>

              {editingReflection.answers && editingReflection.answers.map((ans, aIdx) => (
                <div key={ans.questionId || aIdx} className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <label className="block font-extrabold text-[#1E3A8A] text-[11px] leading-tight">{ans.questionText || `Pertanyaan ${ans.questionId}`}</label>
                  {ans.questionId === 'q4' ? (
                    <textarea
                      rows={2}
                      value={ans.answer || ''}
                      onChange={(e) => {
                        const newAns = [...editingReflection.answers];
                        newAns[aIdx] = { ...newAns[aIdx], answer: e.target.value.toUpperCase() };
                        setEditingReflection({ ...editingReflection, answers: newAns });
                      }}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg font-medium text-slate-800 uppercase"
                    />
                  ) : (
                    <select
                      value={ans.answer || ''}
                      onChange={(e) => {
                        const newAns = [...editingReflection.answers];
                        newAns[aIdx] = { ...newAns[aIdx], answer: e.target.value };
                        setEditingReflection({ ...editingReflection, answers: newAns });
                      }}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg font-semibold text-slate-800"
                    >
                      <option value="Sangat Setuju">Sangat Setuju</option>
                      <option value="Setuju">Setuju</option>
                      <option value="Tidak Setuju">Tidak Setuju</option>
                      <option value="Sangat Tidak Setuju">Sangat Tidak Setuju</option>
                    </select>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingReflection(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl uppercase cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveEditReflection}
                className="px-5 py-2 bg-[#1E3A8A] hover:bg-[#1e40af] text-white text-xs font-bold rounded-xl uppercase shadow-md cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Teacher Evaluation Modal */}
      {editingTeacherEval && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-[#1E3A8A] uppercase tracking-wider">✏️ Edit Penilaian Guru</h3>
              <button onClick={() => setEditingTeacherEval(null)} className="text-slate-400 font-bold text-lg cursor-pointer">&times;</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Nama Siswa</label>
                <input
                  type="text"
                  value={editingTeacherEval.studentName || ''}
                  onChange={(e) => setEditingTeacherEval({ ...editingTeacherEval, studentName: e.target.value.toUpperCase() })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 uppercase"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Mata Pelajaran</label>
                <input
                  type="text"
                  value={editingTeacherEval.subject || ''}
                  onChange={(e) => setEditingTeacherEval({ ...editingTeacherEval, subject: e.target.value.toUpperCase() })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-[#1E3A8A] uppercase"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Nilai (0 - 100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editingTeacherEval.grade}
                  onChange={(e) => setEditingTeacherEval({ ...editingTeacherEval, grade: Number(e.target.value) })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-emerald-700"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Catatan Evaluasi Guru</label>
                <textarea
                  rows={3}
                  value={editingTeacherEval.notes || ''}
                  onChange={(e) => setEditingTeacherEval({ ...editingTeacherEval, notes: e.target.value.toUpperCase() })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 uppercase"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingTeacherEval(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl uppercase cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSaveTeacherEvaluation(
                    editingTeacherEval.studentName,
                    editingTeacherEval.subject,
                    editingTeacherEval.grade,
                    editingTeacherEval.notes
                  );
                  setEditingTeacherEval(null);
                }}
                className="px-5 py-2 bg-[#1E3A8A] hover:bg-[#1e40af] text-white text-xs font-bold rounded-xl uppercase shadow-md cursor-pointer"
              >
                Simpan Penilaian
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Supabase Integration & Security Auth Modal */}
      <SupabaseModal 
        isOpen={isSupabaseModalOpen} 
        onClose={() => setIsSupabaseModalOpen(false)} 
      />

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-400 mt-auto">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p>&copy; {new Date().getFullYear()} CLEAR - Collaborative Logbook for Evaluation and Anti-Labelling Reform. Hak Cipta Dilindungi.</p>
          <div className="flex gap-4 font-bold text-slate-500">
            <button 
              type="button" 
              onClick={() => {
                setActiveTab('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
                triggerToast('Panduan Penggunaan CLEAR: Silakan baca informasi dan langkah di Home Dashboard.', 'success');
              }}
              className="hover:text-[#1E3A8A] cursor-pointer transition-colors border-none bg-transparent"
            >
              Panduan Penggunaan
            </button>
            <span>&bull;</span>
            <button 
              type="button" 
              onClick={() => triggerToast('SMA Negeri 3 Malang — Sekolah Penggerak Sistem CLEAR Anti-Labelling', 'success')}
              className="hover:text-[#1E3A8A] cursor-pointer transition-colors border-none bg-transparent"
            >
              SMA Negeri 3 Malang
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
}

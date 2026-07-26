export type UserRole = 'admin' | 'guru' | 'siswa';

export interface User {
  id: string;
  role: UserRole;
  name: string;
  nis?: string;
  kelas?: string;
  kelompok?: string;
}

export interface Activity {
  id: string;
  name: string;       // Nama Kelompok
  subject: string;    // Mata Pelajaran
  members: string;    // Anggota Kelompok
  startDate: string;  // Tanggal Mulai
  dueDate: string;    // Batas Waktu
  status: 'Aktif' | 'Selesai' | 'Tertunda'; // Status
  contributionDesc?: string;
  simulatedDocUrl?: string;
}

export interface Validation {
  id: string;
  studentName: string;    // Nama Siswa
  voterName?: string;     // Pemilih (Siswa yang menilai)
  subject?: string;       // Mata Pelajaran
  contribution: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang' | 'Sangat Kurang'; // Kontribusi
  responsibility: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang' | 'Sangat Kurang'; // Tanggung Jawab
  cooperation: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang' | 'Sangat Kurang'; // Kerja Sama
  notes: string;          // Catatan
  createdAt: string;
}

export interface ReflectionAnswer {
  questionId: string;
  questionText: string;
  answer: 'Sangat Setuju' | 'Setuju' | 'Tidak Setuju' | 'Sangat Tidak Setuju' | ''; // Pilihan Jawaban
  score?: number; // Skor otomatis
}

export interface ReflectionSubmission {
  id: string;
  studentName: string;
  subject?: string;
  answers: ReflectionAnswer[];
  updatedAt: string;
}

export interface TeacherEvaluation {
  id: string;
  studentName: string;
  subject: string;       // Mata Pelajaran (e.g. Matematika, Fisika, Bahasa Indonesia)
  teacherName: string;   // Nama Guru Penilai
  grade: number;         // Nilai Guru (0-100)
  notes: string;         // Catatan Evaluasi Guru
  updatedAt: string;
}

export interface Recap {
  id: string;
  studentName: string;
  nis?: string;
  kelas?: string;
  kelompok?: string;
  validationScore: number;    // Skor Validasi (0-100)
  reflectionScore: number;    // Skor Refleksi (0-100)
  contributionLevel: 'Sangat Tinggi' | 'Tinggi' | 'Cukup' | 'Kurang' | 'Belum Ada'; // Tingkat Kontribusi
  finalStatus: 'Selesai' | 'Ditinjau' | 'Belum Lengkap'; // Status Akhir
  teacherEvaluations?: TeacherEvaluation[]; // Rincian nilai guru per mapel
}

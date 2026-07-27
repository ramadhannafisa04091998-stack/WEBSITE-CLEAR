import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { Activity, Validation, ReflectionSubmission, Recap } from "./src/types";

let supabaseServerClient: SupabaseClient | null = null;
function getSupabaseServer(): SupabaseClient | null {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!supabaseServerClient) {
    try {
      supabaseServerClient = createClient(url, key);
    } catch (e) {
      console.error("Gagal inisialisasi Supabase Server client:", e);
      return null;
    }
  }
  return supabaseServerClient;
}

const DB_PATH = path.join(process.cwd(), "db.json");

// Define pre-populated reflection questions
const INITIAL_QUESTIONS = [
  { id: "q1", text: "Saya berkontribusi aktif dalam menyelesaikan tugas kelompok." },
  { id: "q2", text: "Saya bertanggung jawab terhadap tugas yang diberikan." },
  { id: "q3", text: "Saya aktif memberikan pendapat selama diskusi kelompok." },
  { id: "q4", text: "Saya membantu anggota kelompok ketika mengalami kesulitan." }
];

// Helper to load/save database
function loadDatabase() {
  if (!fs.existsSync(DB_PATH)) {
    const initialDB = {
      users: [
        {
          id: "user-guru-1",
          name: "EVITA MUTMAINAH",
          nis: "EVITA123",
          role: "guru",
          password: "EVITA123",
          kelas: "-",
          kelompok: "-"
        },
        {
          id: "user-guru-2",
          name: "WAHYU WIDIASTUTI",
          nis: "WAHYU123",
          role: "guru",
          password: "WAHYU123",
          kelas: "-",
          kelompok: "-"
        },
        {
          id: "user-guru-3",
          name: "LANTIP WICAKSANA",
          nis: "LANTIP123",
          role: "guru",
          password: "LANTIP123",
          kelas: "-",
          kelompok: "-"
        }
      ],
      activities: [] as Activity[],
      validations: [] as Validation[],
      reflections: [] as ReflectionSubmission[],
      teacherEvaluations: []
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initialDB, null, 2));
    return initialDB;
  }
  try {
    const db = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
    if (!db.teacherEvaluations) db.teacherEvaluations = [];
    let changed = false;

    // Ensure Administrator account exists
    const adminUser = {
      id: "user-admin-growin",
      name: "ADMIN GROWIN",
      nis: "GROWINMENANG",
      role: "admin",
      password: "GROWINMENANG",
      kelas: "ADMINISTRATOR",
      kelompok: "SISTEM"
    };

    const adminExists = db.users.find((u: any) => u.name.toLowerCase() === adminUser.name.toLowerCase() || u.nis === adminUser.nis);
    if (!adminExists) {
      db.users.unshift(adminUser);
      changed = true;
    } else {
      if (adminExists.role !== "admin" || adminExists.nis !== adminUser.nis) {
        adminExists.role = "admin";
        adminExists.nis = adminUser.nis;
        adminExists.name = adminUser.name;
        adminExists.password = adminUser.password;
        changed = true;
      }
    }

    // Ensure teacher accounts exist
    const teacherList = [
      { id: "user-guru-1", name: "EVITA MUTMAINAH", nis: "EVITA123", role: "guru", password: "EVITA123", kelas: "-", kelompok: "-" },
      { id: "user-guru-2", name: "WAHYU WIDIASTUTI", nis: "WAHYU123", role: "guru", password: "WAHYU123", kelas: "-", kelompok: "-" },
      { id: "user-guru-3", name: "LANTIP WICAKSANA", nis: "LANTIP123", role: "guru", password: "LANTIP123", kelas: "-", kelompok: "-" }
    ];

    teacherList.forEach(t => {
      const exists = db.users.find((u: any) => u.name.toLowerCase() === t.name.toLowerCase() || u.id === t.id);
      if (!exists) {
        db.users.push(t);
        changed = true;
      } else {
        if (exists.name !== t.name || exists.nis !== t.nis) {
          exists.name = t.name;
          exists.nis = t.nis;
          exists.password = t.password;
          exists.role = "guru";
          changed = true;
        }
      }
    });

    // Remove any legacy "Guru Budi" or "Budi Santoso" test users
    const filteredUsers = db.users.filter((u: any) => !u.name.toLowerCase().includes("budi"));
    if (filteredUsers.length !== db.users.length) {
      db.users = filteredUsers;
      changed = true;
    }

    if (db.users) {
      db.users.forEach((u: any) => {
        if (u.role === "siswa") {
          if (u.kelas !== "XII-A") {
            u.kelas = "XII-A";
            changed = true;
          }
          if (u.kelompok !== "") {
            u.kelompok = "";
            changed = true;
          }
        }
      });
    }
    if (changed) {
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    }
    return db;
  } catch (e) {
    console.error("Error reading database file, resetting", e);
    return { users: [], activities: [], validations: [], reflections: [] };
  }
}

function saveDatabase(data: any) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// Simple auth token generator / decoder
function generateToken(user: any): string {
  const payload = { 
    id: user.id, 
    role: user.role, 
    name: user.name, 
    nis: user.nis || "",
    kelas: user.kelas || "XII-A",
    kelompok: user.kelompok || ""
  };
  return Buffer.from(JSON.stringify(payload)).toString("base64");
}

function decodeToken(token: string): any | null {
  try {
    const payloadStr = Buffer.from(token, "base64").toString("utf8");
    return JSON.parse(payloadStr);
  } catch (e) {
    return null;
  }
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

  // Run initial load and database migrations
  loadDatabase();

  app.use(express.json());

  // Log requests
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
  });

  // Supabase status endpoint
  app.get("/api/supabase/status", async (req, res) => {
    const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "";
    const client = getSupabaseServer();
    const configured = Boolean(url && url.length > 0 && client);
    let connected = false;
    let userCount = 0;
    if (configured && client) {
      try {
        const { data, error } = await client.from("users").select("id");
        if (!error) {
          connected = true;
          userCount = data ? data.length : 0;
        }
      } catch (err) {
        connected = false;
      }
    }
    res.json({
      configured,
      connected,
      userCount,
      url: url ? url.substring(0, 25) + "..." : null
    });
  });

  // Auth Middleware
  const requireAuth = (req: any, res: express.Response, next: express.NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({ error: "Unauthorized: No token provided" });
      return;
    }
    const token = authHeader.replace("Bearer ", "");
    const decoded = decodeToken(token);
    if (!decoded) {
      res.status(401).json({ error: "Unauthorized: Invalid token" });
      return;
    }
    req.user = decoded;
    next();
  };

  // --- Auth Endpoints ---

  app.post("/api/auth/register", async (req, res) => {
    const { name, nis, role, kelas, kelompok } = req.body;
    if (!name || !nis) {
      res.status(400).json({ error: "Nama dan NIS wajib diisi" });
      return;
    }

    const assignedRole = role === "guru" ? "guru" : "siswa";
    const db = loadDatabase();

    const existingUser = db.users.find((u: any) => u.name.toLowerCase() === name.toLowerCase());
    if (existingUser) {
      res.status(400).json({ error: "Nama sudah terdaftar" });
      return;
    }

    const newUser = {
      id: "user-" + Math.random().toString(36).substring(2, 11),
      name: name.trim(),
      nis: String(nis).trim(),
      password: String(nis).trim(),
      role: assignedRole,
      kelas: kelas || "XII-A",
      kelompok: kelompok || ""
    };

    db.users.push(newUser);
    saveDatabase(db);

    const supabase = getSupabaseServer();
    if (supabase) {
      try {
        await supabase.from("users").insert({
          id: newUser.id,
          name: newUser.name,
          nis: newUser.nis,
          role: newUser.role,
          kelas: newUser.kelas,
          kelompok: newUser.kelompok
        });
      } catch (err) {
        console.error("Failed to insert user into Supabase:", err);
      }
    }

    const token = generateToken(newUser);
    res.status(201).json({
      user: { id: newUser.id, name: newUser.name, role: newUser.role, nis: newUser.nis, kelas: newUser.kelas, kelompok: newUser.kelompok },
      token
    });
  });

  app.post("/api/auth/login", async (req, res) => {
    const { name, nis } = req.body;
    if (!name || !nis) {
      res.status(400).json({ error: "Nama lengkap dan NIS harus diisi" });
      return;
    }

    let searchName = name.trim();
    let searchNis = String(nis).trim();

    // UX Shortcut for Guru
    if (searchName.toLowerCase() === "guru" && searchNis.toLowerCase() === "guru") {
      searchName = "EVITA MUTMAINAH";
      searchNis = "EVITA123";
    }

    const supabase = getSupabaseServer();
    let user: any = null;

    // 1. If Supabase is connected, check Supabase DB first
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("users")
          .select("*")
          .ilike("name", searchName)
          .eq("nis", searchNis)
          .maybeSingle();

        if (data) {
          user = {
            id: data.id,
            name: data.name,
            nis: data.nis,
            role: data.role,
            kelas: data.kelas || "XII-A",
            kelompok: data.kelompok || ""
          };
        } else {
          // Check if NIS exists with different name
          const { data: nisCheck } = await supabase
            .from("users")
            .select("id, name")
            .eq("nis", searchNis)
            .maybeSingle();

          if (nisCheck) {
            res.status(401).json({ error: "Nama lengkap tidak sesuai dengan NIS yang terdaftar di Supabase Database." });
            return;
          }
        }
      } catch (err) {
        console.error("Supabase login check error:", err);
      }
    }

    // 2. Fallback to Local JSON DB if user not found in Supabase or Supabase is not configured yet
    if (!user) {
      const db = loadDatabase();
      let localUser = db.users.find(
        (u: any) =>
          u.name.toLowerCase() === searchName.toLowerCase() &&
          (String(u.nis).trim() === searchNis || String(u.password).trim() === searchNis)
      );

      if (!localUser) {
        // Dynamic registration for test names in demo mode
        const nameExists = db.users.some((u: any) => u.name.toLowerCase() === searchName.toLowerCase());
        if (!nameExists && searchName.toLowerCase() !== "guru") {
          const newUser = {
            id: "user-" + Math.random().toString(36).substring(2, 11),
            name: searchName,
            nis: searchNis,
            password: searchNis,
            role: "siswa",
            kelas: "XII-A",
            kelompok: ""
          };
          db.users.push(newUser);
          saveDatabase(db);

          // Also insert into Supabase if Supabase is connected
          if (supabase) {
            try {
              await supabase.from("users").insert({
                id: newUser.id,
                name: newUser.name,
                nis: newUser.nis,
                role: newUser.role,
                kelas: newUser.kelas,
                kelompok: newUser.kelompok
              });
            } catch (err) {
              console.error("Failed to sync new user to Supabase:", err);
            }
          }

          localUser = newUser;
        } else {
          res.status(401).json({ error: "Nama lengkap atau NIS tidak cocok / tidak ditemukan." });
          return;
        }
      }

      user = localUser;
    }

    const token = generateToken(user);
    res.json({
      user: { 
        id: user.id, 
        name: user.name, 
        role: user.role, 
        nis: user.nis, 
        kelas: user.kelas || "XII-A", 
        kelompok: user.kelompok || "" 
      },
      token,
      isSupabaseConnected: Boolean(supabase)
    });
  });

  app.post("/api/auth/logout", (req, res) => {
    res.json({ message: "Successfully logged out" });
  });

  app.get("/api/auth/me", requireAuth, (req: any, res) => {
    res.json({ user: req.user });
  });

  app.put("/api/auth/profile", requireAuth, (req: any, res) => {
    const { kelompok } = req.body;
    const db = loadDatabase();
    const user = db.users.find((u: any) => u.id === req.user.id);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    user.kelompok = kelompok || "";
    saveDatabase(db);

    const newToken = generateToken(user);
    res.json({
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        nis: user.nis,
        kelas: user.kelas || "XII-A",
        kelompok: user.kelompok || ""
      },
      token: newToken
    });
  });

  // --- Activities Endpoints (Kegiatan Berkelompok) ---

  app.get("/api/activities", requireAuth, (req: any, res) => {
    const db = loadDatabase();
    const activities = db.activities || [];
    // Return all activities so both teachers and students can view group members' logbook answers during peer validation
    res.json(activities);
  });

  app.post("/api/activities", requireAuth, (req: any, res) => {
    const { name, subject, members, startDate, dueDate, status, contributionDesc, simulatedDocUrl } = req.body;
    if (!name || !subject || !members || !startDate || !dueDate) {
      res.status(400).json({ error: "All fields are required" });
      return;
    }

    const db = loadDatabase();
    const newActivity: any = {
      id: "activity-" + Math.random().toString(36).substring(2, 11),
      name,
      subject,
      members,
      startDate,
      dueDate,
      status: status || "Aktif",
      contributionDesc: contributionDesc || "",
      simulatedDocUrl: simulatedDocUrl || "",
      createdBy: req.user.name
    };

    if (!db.activities) db.activities = [];
    db.activities.push(newActivity);
    saveDatabase(db);

    res.status(201).json(newActivity);
  });

  app.delete("/api/activities/:id", requireAuth, (req: any, res) => {
    const db = loadDatabase();
    if (!db.activities) db.activities = [];
    const index = db.activities.findIndex((a: Activity) => a.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: "Activity not found" });
      return;
    }

    if (req.user.role === "guru") {
      res.status(403).json({ error: "Forbidden: Guru tidak dapat menghapus logbook kelompok yang telah dikumpulkan siswa." });
      return;
    }

    if (req.user.role === "siswa") {
      const isMember = db.activities[index].members && db.activities[index].members.toLowerCase().includes(req.user.name.toLowerCase());
      if (!isMember) {
        res.status(403).json({ error: "Forbidden: You are not a member of this activity group" });
        return;
      }
    }

    db.activities.splice(index, 1);
    saveDatabase(db);
    res.json({ success: true });
  });

  app.put("/api/activities/:id", requireAuth, (req: any, res) => {
    const db = loadDatabase();
    if (!db.activities) db.activities = [];
    const index = db.activities.findIndex((a: Activity) => a.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: "Activity not found" });
      return;
    }

    if (req.user.role === "guru") {
      res.status(403).json({ error: "Forbidden: Guru tidak dapat mengubah logbook kelompok yang telah dikumpulkan siswa." });
      return;
    }

    if (req.user.role === "siswa") {
      const isMember = db.activities[index].members && db.activities[index].members.toLowerCase().includes(req.user.name.toLowerCase());
      if (!isMember) {
        res.status(403).json({ error: "Forbidden: You are not a member of this activity group" });
        return;
      }
    }

    db.activities[index] = {
      ...db.activities[index],
      ...req.body
    };
    saveDatabase(db);
    res.json(db.activities[index]);
  });

  app.post("/api/activities/reset", requireAuth, (req: any, res) => {
    const db = loadDatabase();
    db.activities = [];
    saveDatabase(db);
    res.json({ success: true, message: "Semua data kelompok berhasil di-reset!" });
  });

  // --- Validations Endpoints (Validasi Personal) ---

  app.get("/api/validations", requireAuth, (req: any, res) => {
    const db = loadDatabase();
    const validations = db.validations || [];
    if (req.user.role === "guru" || req.user.role === "admin") {
      res.json(validations);
    } else {
      // Siswa: only get validations created by this student (voterName) OR addressed to this student (studentName - validasi diri)
      const filtered = validations.filter(
        (v: any) =>
          (v.voterName && v.voterName.toLowerCase() === req.user.name.toLowerCase()) ||
          (v.studentName && v.studentName.toLowerCase() === req.user.name.toLowerCase())
      );
      res.json(filtered);
    }
  });

  app.post("/api/validations", requireAuth, (req: any, res) => {
    const { studentName, contribution, responsibility, cooperation, notes, subject } = req.body;
    if (!studentName || !contribution || !responsibility || !cooperation) {
      res.status(400).json({ error: "Name, contribution, responsibility, and cooperation are required" });
      return;
    }

    const db = loadDatabase();
    const newValidation: any = {
      id: "val-" + Math.random().toString(36).substring(2, 11),
      studentName,
      voterName: req.user.name,
      subject: subject || "Matematika",
      contribution,
      responsibility,
      cooperation,
      notes: notes || "",
      createdAt: new Date().toISOString()
    };

    if (!db.validations) db.validations = [];
    db.validations.push(newValidation);
    saveDatabase(db);

    res.status(201).json(newValidation);
  });

  app.delete("/api/validations/:id", requireAuth, (req: any, res) => {
    if (req.user.role === "guru") {
      res.status(403).json({ error: "Guru tidak dapat menghapus jawaban validasi siswa. Hanya Admin yang dapat menghapusnya." });
      return;
    }
    const db = loadDatabase();
    if (!db.validations) db.validations = [];
    const index = db.validations.findIndex((v: Validation) => v.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: "Validation not found" });
      return;
    }
    db.validations.splice(index, 1);
    saveDatabase(db);
    res.json({ success: true });
  });

  // --- Reflections Endpoints (Refleksi Diri) ---

  app.get("/api/reflections", requireAuth, (req: any, res) => {
    const db = loadDatabase();
    if (!db.reflections) db.reflections = [];

    if (req.user.role === "guru" || req.user.role === "admin") {
      res.json(db.reflections);
    } else {
      // Return ALL reflections belonging to this student across all subjects
      const studentReflections = db.reflections.filter(
        (r: ReflectionSubmission) => r.studentName.toLowerCase() === req.user.name.toLowerCase()
      );
      res.json(studentReflections);
    }
  });

  app.get("/api/reflections/questions", (req, res) => {
    res.json(INITIAL_QUESTIONS);
  });

  app.post("/api/reflections", requireAuth, (req: any, res) => {
    const { answers, subject } = req.body;
    if (!answers || !Array.isArray(answers)) {
      res.status(400).json({ error: "Answers array is required" });
      return;
    }

    const studentName = req.user.name || "Siswa Anonim";
    const selectedSubject = (subject && subject.trim()) ? subject.trim() : "Matematika";
    const db = loadDatabase();
    if (!db.reflections) db.reflections = [];

    // Find index of existing reflection for this student AND specific subject
    const existingIndex = db.reflections.findIndex(
      (r: ReflectionSubmission) => 
        r.studentName.toLowerCase() === studentName.toLowerCase() &&
        ((r.subject || "Matematika").toLowerCase() === selectedSubject.toLowerCase())
    );

    const submission: ReflectionSubmission = {
      id: existingIndex >= 0 ? db.reflections[existingIndex].id : "ref-" + Math.random().toString(36).substring(2, 11),
      studentName,
      subject: selectedSubject,
      answers,
      updatedAt: new Date().toISOString()
    };

    if (existingIndex >= 0) {
      db.reflections[existingIndex] = submission;
    } else {
      db.reflections.push(submission);
    }

    saveDatabase(db);
    res.json(submission);
  });

  app.delete("/api/reflections/:id", requireAuth, (req: any, res) => {
    if (req.user.role === "guru") {
      res.status(403).json({ error: "Guru tidak dapat menghapus refleksi siswa. Hanya Admin yang dapat menghapusnya." });
      return;
    }
    const db = loadDatabase();
    if (!db.reflections) db.reflections = [];
    const index = db.reflections.findIndex((r: any) => r.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: "Reflection not found" });
      return;
    }
    if (req.user.role === "siswa" && db.reflections[index].studentName.toLowerCase() !== req.user.name.toLowerCase()) {
      res.status(403).json({ error: "Forbidden: Cannot delete other student's reflection" });
      return;
    }
    db.reflections.splice(index, 1);
    saveDatabase(db);
    res.json({ success: true });
  });

  // --- Teacher Evaluations / Penilaian Guru Endpoints ---

  app.get("/api/teacher-evaluations", requireAuth, (req: any, res) => {
    const db = loadDatabase();
    const evals = db.teacherEvaluations || [];
    if (req.user.role === "guru" || req.user.role === "admin") {
      const subjectFilter = req.query.subject;
      if (subjectFilter) {
        res.json(evals.filter((e: any) => e.subject.toLowerCase() === String(subjectFilter).toLowerCase()));
      } else {
        res.json(evals);
      }
    } else {
      // Siswa: view only their own teacher evaluations
      const studentEvals = evals.filter((e: any) => e.studentName.toLowerCase() === req.user.name.toLowerCase());
      res.json(studentEvals);
    }
  });

  app.post("/api/teacher-evaluations", requireAuth, (req: any, res) => {
    if (req.user.role !== "guru" && req.user.role !== "admin") {
      res.status(403).json({ error: "Hanya Guru atau Admin yang dapat memberikan penilaian." });
      return;
    }

    const { studentName, subject, grade, notes } = req.body;
    if (!studentName || !subject || grade === undefined || grade === null) {
      res.status(400).json({ error: "Nama siswa, mata pelajaran, dan nilai wajib diisi" });
      return;
    }

    const db = loadDatabase();
    if (!db.teacherEvaluations) db.teacherEvaluations = [];

    const existingIdx = db.teacherEvaluations.findIndex(
      (e: any) => e.studentName.toLowerCase() === studentName.toLowerCase() && e.subject.toLowerCase() === subject.toLowerCase()
    );

    const evaluation = {
      id: existingIdx >= 0 ? db.teacherEvaluations[existingIdx].id : "teacheval-" + Math.random().toString(36).substring(2, 11),
      studentName,
      subject,
      teacherName: req.user.name,
      grade: Number(grade),
      notes: notes || "",
      updatedAt: new Date().toISOString()
    };

    if (existingIdx >= 0) {
      db.teacherEvaluations[existingIdx] = evaluation;
    } else {
      db.teacherEvaluations.push(evaluation);
    }

    saveDatabase(db);
    res.json(evaluation);
  });

  app.delete("/api/teacher-evaluations/:id", requireAuth, (req: any, res) => {
    if (req.user.role !== "guru" && req.user.role !== "admin") {
      res.status(403).json({ error: "Hanya Guru atau Admin yang dapat menghapus penilaian guru." });
      return;
    }
    const db = loadDatabase();
    if (!db.teacherEvaluations) db.teacherEvaluations = [];
    const index = db.teacherEvaluations.findIndex((e: any) => e.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: "Penilaian tidak ditemukan" });
      return;
    }
    db.teacherEvaluations.splice(index, 1);
    saveDatabase(db);
    res.json({ success: true });
  });

  app.put("/api/validations/:id", requireAuth, (req: any, res) => {
    if (req.user.role === "guru") {
      res.status(403).json({ error: "Guru tidak dapat mengedit jawaban validasi siswa. Hanya Admin yang dapat mengeditnya." });
      return;
    }
    const db = loadDatabase();
    if (!db.validations) db.validations = [];
    const index = db.validations.findIndex((v: Validation) => v.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: "Validation not found" });
      return;
    }
    db.validations[index] = {
      ...db.validations[index],
      ...req.body
    };
    saveDatabase(db);
    res.json(db.validations[index]);
  });

  app.put("/api/reflections/:id", requireAuth, (req: any, res) => {
    if (req.user.role === "guru") {
      res.status(403).json({ error: "Guru tidak dapat mengedit refleksi siswa. Hanya Admin yang dapat mengeditnya." });
      return;
    }
    const db = loadDatabase();
    if (!db.reflections) db.reflections = [];
    const index = db.reflections.findIndex((r: any) => r.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: "Reflection not found" });
      return;
    }
    db.reflections[index] = {
      ...db.reflections[index],
      ...req.body
    };
    saveDatabase(db);
    res.json(db.reflections[index]);
  });

  app.post("/api/admin/reset", requireAuth, (req: any, res) => {
    if (req.user.role !== "admin") {
      res.status(403).json({ error: "Hanya Administrator yang memiliki akses reset penuh." });
      return;
    }
    const { target } = req.body; // 'all' | 'activities' | 'validations' | 'reflections' | 'teacherEvaluations'
    const db = loadDatabase();
    if (target === "activities" || target === "all") db.activities = [];
    if (target === "validations" || target === "all") db.validations = [];
    if (target === "reflections" || target === "all") db.reflections = [];
    if (target === "teacherEvaluations" || target === "all") db.teacherEvaluations = [];
    saveDatabase(db);
    res.json({ success: true, message: `Data ${target || 'semua'} berhasil di-reset!` });
  });

  // System settings endpoints for Admin Customizer
  app.get("/api/settings", (req, res) => {
    const db = loadDatabase();
    const defaultSettings = {
      systemTitle: "CLEAR",
      systemSubtitle: "Collaborative Logbook for Evaluation and Anti-Labelling Reform",
      announcement: "",
      customSubjects: ["Matematika", "Fisika", "Biologi", "Kimia", "Sosiologi", "Geografi", "Bahasa Indonesia", "Bahasa Inggris", "Sejarah", "Informatika", "BK"],
      hiddenButtons: []
    };
    res.json(db.settings || defaultSettings);
  });

  app.put("/api/settings", requireAuth, (req: any, res) => {
    if (req.user.role !== "admin") {
      res.status(403).json({ error: "Hanya Administrator yang dapat mengubah pengaturan sistem." });
      return;
    }
    const db = loadDatabase();
    db.settings = {
      ...(db.settings || {}),
      ...req.body
    };
    saveDatabase(db);
    res.json(db.settings);
  });

  // --- Dynamic Recaps Endpoints (Rekap Akhir) ---

  app.get("/api/recaps", requireAuth, (req: any, res) => {
    const db = loadDatabase();
    const validations: Validation[] = db.validations || [];
    const reflections: ReflectionSubmission[] = db.reflections || [];
    const teacherEvaluations: any[] = db.teacherEvaluations || [];
    const users: any[] = db.users || [];

    // Helper to score validation choice (Sangat Baik = 5, ..., Sangat Kurang = 1)
    const getValScore = (choice: string): number => {
      switch (choice) {
        case "Sangat Baik": return 5;
        case "Baik": return 4;
        case "Cukup": return 3;
        case "Kurang": return 2;
        case "Sangat Kurang": return 1;
        default: return 3;
      }
    };

    // Helper to score reflection choice directly into corresponding midpoints of the score ranges
    const getReflectScore = (choice: string, explicitScore?: number): number => {
      if (typeof explicitScore === 'number' && explicitScore > 0) return explicitScore;
      if (!choice) return 0;
      const c = choice.toUpperCase().trim();
      if (c.includes("SANGAT SETUJU")) return 90;
      if (c.includes("SANGAT TIDAK SETUJU")) return 30;
      if (c.includes("SETUJU")) return 70;
      if (c.includes("TIDAK SETUJU")) return 50;
      return 0;
    };

    // Gather all student names that are in users, validations, or reflections
    const studentNamesSet = new Set<string>();

    // Add registered siswa names
    users.forEach((u: any) => {
      if (u.role === "siswa") {
        studentNamesSet.add(u.name);
      }
    });

    // Add validation student names
    validations.forEach((v: Validation) => {
      studentNamesSet.add(v.studentName);
    });

    // Add reflection student names
    reflections.forEach((r: ReflectionSubmission) => {
      studentNamesSet.add(r.studentName);
    });

    const recaps: Recap[] = Array.from(studentNamesSet).map((studentName, idx) => {
      // 1. Calculate Validation Score
      const studentVals = validations.filter(
        (v) => v.studentName.toLowerCase() === studentName.toLowerCase()
      );

      let valScore = 0;
      if (studentVals.length > 0) {
        let totalValPoints = 0;
        studentVals.forEach((v) => {
          totalValPoints += getValScore(v.contribution);
          totalValPoints += getValScore(v.responsibility);
          totalValPoints += getValScore(v.cooperation);
        });
        const avgValRating = totalValPoints / (studentVals.length * 3); // 3 variables per validation
        valScore = Math.round((avgValRating / 5) * 100);
      }

      // 2. Calculate Reflection Score across all reflections submitted by student
      const studentReflectionsList = reflections.filter(
        (r) => r.studentName.toLowerCase() === studentName.toLowerCase()
      );

      let reflectScore = 0;
      let hasReflection = false;
      if (studentReflectionsList.length > 0) {
        hasReflection = true;
        let totalRefPoints = 0;
        let answeredCount = 0;

        studentReflectionsList.forEach((r) => {
          if (r.answers && r.answers.length > 0) {
            r.answers.forEach((ans) => {
              const qScore = getReflectScore(ans.answer, ans.score);
              if (qScore > 0) {
                totalRefPoints += qScore;
                answeredCount++;
              }
            });
          }
        });

        if (answeredCount > 0) {
          reflectScore = Math.round(totalRefPoints / answeredCount);
        } else {
          reflectScore = 80; // default passing score if submitted
        }
      }

      // 3. Contribution Level (Tingkat Kontribusi) based on Validation Score
      let contributionLevel: 'Sangat Tinggi' | 'Tinggi' | 'Cukup' | 'Kurang' | 'Belum Ada' = 'Belum Ada';
      if (studentVals.length > 0) {
        if (valScore >= 85) {
          contributionLevel = 'Sangat Tinggi';
        } else if (valScore >= 70) {
          contributionLevel = 'Tinggi';
        } else if (valScore >= 55) {
          contributionLevel = 'Cukup';
        } else {
          contributionLevel = 'Kurang';
        }
      }

      // 4. Final Status (Status Akhir)
      let finalStatus: 'Selesai' | 'Ditinjau' | 'Belum Lengkap' = 'Belum Lengkap';
      if (studentVals.length > 0 && hasReflection) {
        finalStatus = 'Selesai';
      } else if (studentVals.length > 0 || hasReflection) {
        finalStatus = 'Ditinjau';
      }

      // Find user to attach metadata
      const studentUser = users.find((u: any) => u.name.toLowerCase() === studentName.toLowerCase());

      // Get teacher evaluations for this student
      const studentTeacherEvals = teacherEvaluations.filter(
        (e: any) => e.studentName.toLowerCase() === studentName.toLowerCase()
      );

      return {
        id: `recap-${idx + 1}`,
        studentName,
        nis: studentUser ? studentUser.nis : "-",
        kelas: studentUser ? studentUser.kelas : "XII-A",
        kelompok: studentUser ? studentUser.kelompok : "",
        validationScore: valScore,
        reflectionScore: reflectScore,
        contributionLevel,
        finalStatus,
        teacherEvaluations: studentTeacherEvals
      };
    });

    if (req.user.role === "guru" || req.user.role === "admin") {
      res.json(recaps);
    } else {
      const studentRecap = recaps.filter(
        (r) => r.studentName.toLowerCase() === req.user.name.toLowerCase()
      );
      res.json(studentRecap);
    }
  });

  // Serve static UI or Vite Middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server", err);
});

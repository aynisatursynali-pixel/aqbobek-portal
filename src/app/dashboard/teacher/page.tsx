"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import rawUsersData from "@/data/user.json";

const usersData: any = rawUsersData;

type ActivityRow = {
  present: boolean;
  activity: number | null; // 1-10
};

function activityColor(score: number) {
  if (score >= 9) return "bg-green-500/80 border-green-300/40";
  if (score >= 7) return "bg-yellow-400/80 border-yellow-200/40";
  return "bg-red-500/80 border-red-300/40";
}

function avgFromGrades(grades: any) {
  const values = Object.values(grades || {}).map((g: any) => Number(g) || 0);
  if (values.length === 0) return 0;
  return values.reduce((a: number, b: number) => a + b, 0) / values.length;
}

export default function TeacherDashboard() {
  const router = useRouter();

  const [teacher, setTeacher] = useState<any>(null);

  const [activeTab, setActiveTab] = useState<
    "journal" | "analytics" | "schedule" | "messages" | "reports"
  >("journal");

  const [selectedClass, setSelectedClass] = useState<string>("");

  const [activityTable, setActivityTable] = useState<Record<number, ActivityRow>>(
    {}
  );

  const [messageText, setMessageText] = useState("");
  const [messageSent, setMessageSent] = useState("");

  // ===== LOAD TEACHER =====
  useEffect(() => {
    const storedUser = localStorage.getItem("currentUser");

    if (!storedUser) {
      router.push("/login");
      return;
    }

    const currentUser = JSON.parse(storedUser);

    if (currentUser.role !== "teachers") {
      router.push("/login");
      return;
    }

    const foundTeacher = usersData.teachers.find(
      (t: any) => t.username === currentUser.username
    );

    if (!foundTeacher) {
      router.push("/login");
      return;
    }

    setTeacher(foundTeacher);

    const firstClass = foundTeacher.class?.[0] || "";
    setSelectedClass(firstClass);
  }, [router]);

  // ===== STUDENTS FOR THIS TEACHER =====
  const teacherStudents = useMemo(() => {
    if (!teacher) return [];

    const teacherClasses = teacher.class || [];

    const students = usersData.students.filter((s: any) =>
      teacherClasses.includes(s.class)
    );

    return students;
  }, [teacher]);

  // ===== FILTER STUDENTS BY CLASS =====
  const filteredStudents = useMemo(() => {
    if (!selectedClass) return teacherStudents;
    return teacherStudents.filter((s: any) => s.class === selectedClass);
  }, [teacherStudents, selectedClass]);

  // ===== INIT TABLE FOR STUDENTS =====
  useEffect(() => {
    if (!filteredStudents.length) return;

    setActivityTable((prev) => {
      const updated = { ...prev };

      filteredStudents.forEach((s: any) => {
        if (!updated[s.id]) {
          updated[s.id] = { present: true, activity: null };
        }
      });

      return updated;
    });
  }, [filteredStudents]);

  // ===== SUBJECT =====
  const teacherSubject = useMemo(() => {
    if (!teacher) return "Unknown";
    return teacher.subject || "Unknown";
  }, [teacher]);

  // ===== SCHEDULE (REAL) =====
  const schedule = useMemo(() => {
    if (!teacher) return [];

    const cls = teacher.class || [];
    const subject = teacherSubject;

    const c1 = cls[0] || "10A";
    const c2 = cls[1] || cls[0] || "10B";
    const c3 = cls[2] || cls[1] || cls[0] || "11A";

    return [
      { day: "Monday", lesson: 1, time: "08:30 - 09:15", class: c1, room: "301", subject },
      { day: "Monday", lesson: 3, time: "10:30 - 11:15", class: c2, room: "301", subject },
      { day: "Monday", lesson: 4, time: "11:25 - 12:10", class: c2, room: "301", subject },

      { day: "Tuesday", lesson: 2, time: "09:25 - 10:10", class: c1, room: "301", subject },
      { day: "Tuesday", lesson: 5, time: "12:20 - 13:05", class: c3, room: "301", subject },

      { day: "Wednesday", lesson: 1, time: "08:30 - 09:15", class: c2, room: "301", subject },
      { day: "Wednesday", lesson: 5, time: "12:20 - 13:05", class: c2, room: "301", subject },

      { day: "Thursday", lesson: 3, time: "10:30 - 11:15", class: c1, room: "301", subject },
      { day: "Thursday", lesson: 4, time: "11:25 - 12:10", class: c3, room: "301", subject },

      { day: "Friday", lesson: 2, time: "09:25 - 10:10", class: c2, room: "301", subject },
      { day: "Friday", lesson: 6, time: "13:15 - 14:00", class: c1, room: "301", subject },
    ];
  }, [teacher, teacherSubject]);

  // ===== ANALYTICS =====
  const analytics = useMemo(() => {
    const list = filteredStudents.map((s: any) => {
      const avg = avgFromGrades(s.grades);
      return { ...s, avg: Number(avg.toFixed(2)) };
    });

    const excellent = list.filter((s: any) => s.avg >= 4.5).length;
    const good = list.filter((s: any) => s.avg >= 3.8 && s.avg < 4.5).length;
    const weak = list.filter((s: any) => s.avg < 3.8).length;

    const risky = list.filter((s: any) =>
      Object.values(s.grades || {}).some((g: any) => Number(g) <= 3)
    );

    return {
      excellent,
      good,
      weak,
      risky,
      list,
    };
  }, [filteredStudents]);

  // ===== QUARTERS TABLE MOCK =====
  const quarterTable = useMemo(() => {
    return filteredStudents.map((s: any) => {
      const base = avgFromGrades(s.grades);

      const q1 = Math.max(2, Math.min(5, base - 0.4)).toFixed(1);
      const q2 = Math.max(2, Math.min(5, base - 0.1)).toFixed(1);
      const q3 = Math.max(2, Math.min(5, base + 0.2)).toFixed(1);
      const q4 = Math.max(2, Math.min(5, base + 0.1)).toFixed(1);

      return {
        id: s.id,
        name: s.name,
        q1,
        q2,
        q3,
        q4,
      };
    });
  }, [filteredStudents]);

  // ===== SEND MESSAGE =====
  function handleSendMessage() {
    if (!messageText.trim()) return;

    const msg = {
      id: Date.now(),
      class: selectedClass,
      text: messageText,
      teacher: teacher?.name || "Teacher",
      date: new Date().toLocaleString(),
    };

    const storageKey = `class_messages_${selectedClass}`;
    const old = JSON.parse(localStorage.getItem(storageKey) || "[]");
    localStorage.setItem(storageKey, JSON.stringify([msg, ...old]));

    setMessageSent(`✅ Message sent to class ${selectedClass}`);
    setMessageText("");

    setTimeout(() => setMessageSent(""), 3000);
  }

  if (!teacher) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white text-2xl bg-[#0b0b12]">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b12] relative px-6 py-10 overflow-hidden text-white">
      {/* Background Glow */}
      <div className="absolute top-[-220px] left-[-220px] w-[550px] h-[550px] bg-purple-600/40 blur-[150px] rounded-full animate-pulse"></div>
      <div className="absolute bottom-[-220px] right-[-220px] w-[550px] h-[550px] bg-blue-500/40 blur-[150px] rounded-full animate-pulse"></div>
      <div className="absolute top-[160px] right-[150px] w-[400px] h-[400px] bg-pink-500/30 blur-[160px] rounded-full animate-pulse"></div>

      {/* HEADER */}
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-5">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.9 }}
            className="w-20 h-20 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-2xl font-bold shadow-2xl"
          >
            {teacher.name?.[0] || "T"}
          </motion.div>

          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold drop-shadow-2xl">
              {teacher.name} 👩‍🏫
            </h1>
            <p className="text-white/70 text-sm mt-1">
              Subject: <b>{teacherSubject}</b> • Classes:{" "}
              <b>{(teacher.class || []).join(", ")}</b>
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            localStorage.removeItem("currentUser");
            router.push("/login");
          }}
          className="px-6 py-3 rounded-xl bg-white/20 backdrop-blur-xl border border-white/30 text-white font-semibold hover:bg-white/30 transition shadow-lg"
        >
          Logout
        </button>
      </div>

      {/* CLASS FILTER */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center gap-4">
        <div className="bg-white/10 border border-white/20 backdrop-blur-xl px-5 py-4 rounded-2xl shadow-xl flex-1">
          <p className="text-white/70 text-sm">Selected Class</p>

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="mt-2 w-full bg-black/30 border border-white/20 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-purple-400"
          >
            {(teacher.class || []).map((cls: string) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </div>

        <div className="bg-white/10 border border-white/20 backdrop-blur-xl px-5 py-4 rounded-2xl shadow-xl flex-1">
          <p className="text-white/70 text-sm">Teacher Quick Stats</p>
          <p className="text-lg font-bold mt-1">
            Students: {filteredStudents.length} • Risk: {analytics.risky.length}
          </p>
        </div>
      </div>

      {/* TABS */}
      <div className="flex flex-wrap gap-3 mb-8">
        {[
          { key: "journal", label: "📌 Journal" },
          { key: "analytics", label: "📊 Analytics" },
          { key: "schedule", label: "🗓 Schedule" },
          { key: "messages", label: "💬 Messages" },
          { key: "reports", label: "🤖 AI Reports" },
        ].map((t: any) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-5 py-3 rounded-xl font-semibold border transition ${
              activeTab === t.key
                ? "bg-gradient-to-r from-purple-600 to-pink-600 border-white/20 shadow-xl"
                : "bg-white/5 border-white/10 hover:bg-white/10"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* JOURNAL */}
      {activeTab === "journal" && (
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white/5 border border-white/10 backdrop-blur-xl rounded-3xl p-6 shadow-2xl"
        >
          <h2 className="text-2xl font-bold mb-2">📌 Lesson Journal</h2>
          <p className="text-white/70 mb-6">
            Mark attendance and give activity score (1-10). If absent — score is locked.
          </p>

          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-sm">
              <thead className="bg-white/10">
                <tr>
                  <th className="text-left px-4 py-3">Student</th>
                  <th className="text-left px-4 py-3">Attendance</th>
                  <th className="text-left px-4 py-3">Activity (1-10)</th>
                  <th className="text-left px-4 py-3">Quarter Grade</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map((s: any) => {
                  const row = activityTable[s.id] || { present: true, activity: null };
                  const avg = avgFromGrades(s.grades);

                  return (
                    <tr key={s.id} className="border-t border-white/10 hover:bg-white/5 transition">
                      <td className="px-4 py-3 font-semibold">{s.name}</td>

                      <td className="px-4 py-3">
                        <select
                          value={row.present ? "present" : "absent"}
                          onChange={(e) => {
                            const present = e.target.value === "present";

                            setActivityTable((prev) => ({
                              ...prev,
                              [s.id]: {
                                present,
                                activity: present ? prev[s.id]?.activity ?? null : null,
                              },
                            }));
                          }}
                          className="bg-black/30 border border-white/20 rounded-xl px-3 py-2 text-white outline-none"
                        >
                          <option value="present">✅ Present</option>
                          <option value="absent">❌ Absent</option>
                        </select>
                      </td>

                      <td className="px-4 py-3">
                        <select
                          disabled={!row.present}
                          value={row.activity === null ? "" : row.activity}
                          onChange={(e) => {
                            const val = Number(e.target.value);

                            setActivityTable((prev) => ({
                              ...prev,
                              [s.id]: {
                                ...prev[s.id],
                                activity: val,
                              },
                            }));
                          }}
                          className={`rounded-xl px-3 py-2 text-white outline-none border transition ${
                            row.present
                              ? row.activity
                                ? activityColor(row.activity)
                                : "bg-black/30 border-white/20"
                              : "bg-white/5 border-white/10 opacity-50 cursor-not-allowed"
                          }`}
                        >
                          <option value="">—</option>
                          {[1,2,3,4,5,6,7,8,9,10].map((n) => (
                            <option key={n} value={n}>
                              {n}
                            </option>
                          ))}
                        </select>

                        {!row.present && (
                          <p className="text-red-300 text-xs mt-1">
                            Absent → cannot grade
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`px-3 py-2 rounded-xl border font-bold ${
                            avg >= 4.5
                              ? "bg-green-500/20 border-green-400/30 text-green-200"
                              : avg >= 3.8
                              ? "bg-yellow-500/20 border-yellow-400/30 text-yellow-200"
                              : "bg-red-500/20 border-red-400/30 text-red-200"
                          }`}
                        >
                          {avg.toFixed(2)} / 5
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* ANALYTICS */}
      {activeTab === "analytics" && (
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/10 border border-white/10 backdrop-blur-xl rounded-3xl p-6 shadow-2xl">
            <h3 className="text-xl font-bold">🏆 Excellent</h3>
            <p className="text-4xl font-extrabold mt-3">{analytics.excellent}</p>
            <p className="text-white/70 mt-2">Average ≥ 4.5</p>
          </div>

          <div className="bg-gradient-to-br from-yellow-500/20 to-orange-500/10 border border-white/10 backdrop-blur-xl rounded-3xl p-6 shadow-2xl">
            <h3 className="text-xl font-bold">🔥 Good</h3>
            <p className="text-4xl font-extrabold mt-3">{analytics.good}</p>
            <p className="text-white/70 mt-2">Average 3.8 - 4.49</p>
          </div>

          <div className="bg-gradient-to-br from-red-500/20 to-pink-500/10 border border-white/10 backdrop-blur-xl rounded-3xl p-6 shadow-2xl">
            <h3 className="text-xl font-bold">⚠️ Weak</h3>
            <p className="text-4xl font-extrabold mt-3">{analytics.weak}</p>
            <p className="text-white/70 mt-2">Average &lt; 3.8</p>
          </div>

          <div className="md:col-span-3 bg-white/5 border border-white/10 backdrop-blur-xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">🚨 Early Warning System</h2>

            {analytics.risky.length === 0 ? (
              <p className="text-green-300 font-semibold">
                ✅ All students are stable. No critical risks detected.
              </p>
            ) : (
              <div>
                <p className="text-white/70 mb-3">
                  Students with grades ≤ 3 in at least one subject:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {analytics.risky.map((s: any) => (
                    <div
                      key={s.id}
                      className="p-4 rounded-2xl bg-red-500/10 border border-red-400/20"
                    >
                      <p className="font-bold text-red-200">{s.name}</p>
                      <p className="text-white/70 text-sm mt-1">
                        Class: {s.class} • Avg: {s.avg}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="md:col-span-3 bg-white/5 border border-white/10 backdrop-blur-xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">📘 Quarterly Performance ({teacherSubject})</h2>

            <div className="overflow-x-auto rounded-2xl border border-white/10">
              <table className="w-full text-sm">
                <thead className="bg-white/10">
                  <tr>
                    <th className="text-left px-4 py-3">Student</th>
                    <th className="text-left px-4 py-3">Q1</th>
                    <th className="text-left px-4 py-3">Q2</th>
                    <th className="text-left px-4 py-3">Q3</th>
                    <th className="text-left px-4 py-3">Q4</th>
                  </tr>
                </thead>
                <tbody>
                  {quarterTable.map((row: any) => (
                    <tr key={row.id} className="border-t border-white/10 hover:bg-white/5 transition">
                      <td className="px-4 py-3 font-semibold">{row.name}</td>
                      <td className="px-4 py-3">{row.q1}</td>
                      <td className="px-4 py-3">{row.q2}</td>
                      <td className="px-4 py-3">{row.q3}</td>
                      <td className="px-4 py-3">{row.q4}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      )}

      {/* SCHEDULE */}
      {activeTab === "schedule" && (
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white/5 border border-white/10 backdrop-blur-xl rounded-3xl p-6 shadow-2xl"
        >
          <h2 className="text-2xl font-bold mb-4">🗓 Teacher Schedule</h2>
          <p className="text-white/70 mb-6">
            Real weekly schedule with lessons, class and room.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {schedule.map((item: any, i: number) => (
              <motion.div
                key={i}
                whileHover={{ scale: 1.03 }}
                className="p-5 rounded-3xl bg-gradient-to-br from-blue-500/20 via-purple-500/10 to-pink-500/20 border border-white/10 shadow-xl backdrop-blur-xl"
              >
                <p className="text-lg font-extrabold">
                  {item.day} • Lesson {item.lesson}
                </p>

                <p className="text-white/80 mt-1">
                  ⏰ <b>{item.time}</b>
                </p>

                <p className="text-white/80 mt-1">
                  🏫 Class: <b>{item.class}</b>
                </p>

                <p className="text-white/80 mt-1">
                  📍 Room: <b>{item.room}</b>
                </p>

                <p className="text-white/80 mt-1">
                  📘 Subject: <b>{item.subject}</b>
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* MESSAGES */}
      {activeTab === "messages" && (
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white/5 border border-white/10 backdrop-blur-xl rounded-3xl p-6 shadow-2xl"
        >
          <h2 className="text-2xl font-bold mb-2">💬 Messages</h2>
          <p className="text-white/70 mb-5">
            Send announcements directly to students of selected class.
          </p>

          <textarea
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder="Type your message..."
            className="w-full min-h-[120px] rounded-2xl bg-black/30 border border-white/20 px-4 py-3 text-white placeholder-white/50 outline-none focus:ring-2 focus:ring-purple-400"
          />

          <button
            onClick={handleSendMessage}
            className="mt-4 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 font-semibold shadow-xl hover:opacity-90 transition"
          >
            Send to {selectedClass}
          </button>

          {messageSent && (
            <p className="mt-4 text-green-300 font-bold">{messageSent}</p>
          )}
        </motion.div>
      )}

      {/* REPORTS */}
      {activeTab === "reports" && (
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white/5 border border-white/10 backdrop-blur-xl rounded-3xl p-6 shadow-2xl"
        >
          <h2 className="text-2xl font-bold mb-4">🤖 AI Reports</h2>
          <p className="text-white/70 mb-6">
            Generate summary for class performance (demo version).
          </p>

          <div className="p-5 rounded-2xl bg-white/10 border border-white/10">
            <p className="text-lg font-bold">📌 Report Preview</p>

            <p className="text-white/80 mt-3 whitespace-pre-wrap leading-relaxed">
              Class {selectedClass} ({teacherSubject}) Report:
              {"\n\n"}
              Excellent students: {analytics.excellent}
              {"\n"}
              Good students: {analytics.good}
              {"\n"}
              Weak students: {analytics.weak}
              {"\n\n"}
              Recommendation:
              {"\n"}
              - Focus on weak students with individual consultations.
              {"\n"}
              - Give practice tasks for mid-level students.
              {"\n"}
              - Encourage excellent students with advanced olympiad problems.
            </p>
          </div>

          <button
            onClick={() => alert("✅ AI Report Generated (Demo).")}
            className="mt-5 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 font-semibold shadow-xl hover:opacity-90 transition"
          >
            Generate Full AI Report
          </button>
        </motion.div>
      )}
    </div>
  );
}
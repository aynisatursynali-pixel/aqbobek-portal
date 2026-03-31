"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import usersData from "@/data/user.json";

const schoolNews = [
  { title: "📢 Олимпиада по Math", content: "10 лучших учеников примут участие." },
  { title: "🎭 Школьный концерт", content: "Каждый класс подготовил выступления." },
  { title: "🤖 Robotics Club", content: "Открыт набор в кружок робототехники!" },
  { title: "📚 Неделя науки", content: "Будут мастер-классы и выставки проектов." },
];

const achievementsBase = [
  { title: "Отличник месяца", icon: "🏅" },
  { title: "Лучший проект", icon: "🎖️" },
  { title: "100% посещаемость", icon: "🎯" },
  { title: "Победитель олимпиады", icon: "🥇" },
  { title: "Активист школы", icon: "🔥" },
];

const subjectsIcons: Record<string, string> = {
  Math: "📐",
  Physics: "⚡",
  Chemistry: "🧪",
  English: "🇬🇧",
  History: "🏛️",
  Biology: "🧬",
  Geography: "🌍",
  "Computer Science": "💻",
};

function calcRisk(avg: number, attendance: number) {
  let risk = 0;

  if (avg < 4.0) risk += 55;
  else if (avg < 4.5) risk += 30;
  else risk += 10;

  if (attendance < 90) risk += 25;
  else if (attendance < 95) risk += 10;

  if (avg < 3.5) risk += 20;

  if (risk > 95) risk = 95;
  if (risk < 5) risk = 5;

  return risk;
}

export default function StudentDashboard() {
  const router = useRouter();

  const [student, setStudent] = useState<any>(null);

  const [aiSummary, setAiSummary] = useState("");
  const [riskMessage, setRiskMessage] = useState("");

  const [notes, setNotes] = useState<string[]>([]);
  const [newNote, setNewNote] = useState("");

  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const [chatMessages, setChatMessages] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([]);

  useEffect(() => {
    const storedUser = localStorage.getItem("currentUser");

    if (!storedUser) {
      router.push("/login");
      return;
    }

    const currentUser = JSON.parse(storedUser);

    if (currentUser.role !== "students") {
      router.push("/login");
      return;
    }

    const registeredUsers = JSON.parse(localStorage.getItem("users") || "[]");

    const foundStudent =
      registeredUsers.find((u: any) => u.id === currentUser.id) ||
      usersData.students.find((s: any) => s.id === currentUser.id);

    if (!foundStudent) {
      router.push("/login");
      return;
    }

    setStudent(foundStudent);

    const savedNotes = JSON.parse(
      localStorage.getItem(`student_notes_${foundStudent.id}`) || "[]"
    );

    if (savedNotes.length > 0) setNotes(savedNotes);
    else {
      const defaultNotes = [
        "📌 Не забыть домашнее по Math",
        "📌 Подготовиться к контрольной по Physics",
        "📌 Прочитать тему по History",
      ];
      setNotes(defaultNotes);
      localStorage.setItem(
        `student_notes_${foundStudent.id}`,
        JSON.stringify(defaultNotes)
      );
    }

    const savedChat = JSON.parse(
      localStorage.getItem(`student_chat_${foundStudent.id}`) || "[]"
    );
    if (savedChat.length > 0) setChatMessages(savedChat);

    const grades = Object.values(foundStudent.grades || {}).map((g: any) => Number(g) || 0);

    const avg =
      grades.length > 0 ? grades.reduce((a: number, b: number) => a + b, 0) / grades.length : 0;

    const attendance = Number(foundStudent.attendance) || 0;
    const risk = calcRisk(avg, attendance);

    if (risk >= 70) {
      setRiskMessage(`⚠️ Риск завалить следующий СОЧ: ${risk}%`);
    } else if (risk >= 40) {
      setRiskMessage(`🟡 Риск на СОЧ: ${risk}% — стоит подтянуть темы.`);
    } else {
      setRiskMessage(`🟢 Риск на СОЧ: ${risk}% — всё стабильно.`);
    }

    if (avg >= 4.8) {
      setAiSummary("🎉 Ты на уровне ТОП-учеников! Отличный результат.");
    } else if (avg >= 4.3) {
      setAiSummary("💡 Хорошо! Если подтянешь слабый предмет — станешь отличником.");
    } else if (avg >= 3.8) {
      setAiSummary("⚠️ Средний уровень. Нужен план подготовки и дисциплина.");
    } else {
      setAiSummary("🚨 Срочно нужно подтянуть учебу. Я могу помочь сделать план.");
    }
  }, [router]);

  useEffect(() => {
    if (!student) return;
    localStorage.setItem(`student_notes_${student.id}`, JSON.stringify(notes));
  }, [notes, student]);

  useEffect(() => {
    if (!student) return;
    localStorage.setItem(`student_chat_${student.id}`, JSON.stringify(chatMessages));
  }, [chatMessages, student]);

  const parentName = useMemo(() => {
    if (!student) return "Не указан";
    return usersData.parents.find((p: any) => p.id === student.parentId)?.name || "Не указан";
  }, [student]);

  const gradesArray = useMemo(() => {
    if (!student) return [];

    return Object.entries(student.grades || {}).map(([subject, grade]: any) => ({
      subject,
      grade: Number(grade) || 0,
      percent: Math.round(((Number(grade) || 0) / 5) * 100),
    }));
  }, [student]);

  const avgGrade = useMemo(() => {
    if (gradesArray.length === 0) return 0;
    return gradesArray.reduce((sum, g) => sum + g.grade, 0) / gradesArray.length;
  }, [gradesArray]);

  const leaderboard = useMemo(() => {
    const list = usersData.students.map((s: any) => {
      const g = Object.values(s.grades || {}).map((x: any) => Number(x) || 0);
      const avg = g.length ? g.reduce((a: number, b: number) => a + b, 0) / g.length : 0;
      return { name: s.name, class: s.class, avg: Number(avg.toFixed(2)) };
    });

    return list.sort((a, b) => b.avg - a.avg).slice(0, 5);
  }, []);

  const portfolio = useMemo(() => {
    return [
      { title: "🏆 Олимпиада по математике", year: "2025", status: "Verified" },
      { title: "📜 Certificate: English B2", year: "2024", status: "Verified" },
      { title: "🤖 Robotics Hackathon", year: "2025", status: "Pending" },
      { title: "🎭 School Concert Participation", year: "2024", status: "Verified" },
    ];
  }, []);

  async function handleSendMessage() {
    if (!chatInput.trim() || chatLoading) return;

    const userMessage = chatInput.trim();
    setChatInput("");

    const newMessages = [
      ...chatMessages,
      { role: "user" as const, content: userMessage },
    ];

    setChatMessages(newMessages);
    setChatLoading(true);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages,
          student,
        }),
      });

      const data = await res.json();

      if (!data.reply) {
        setChatMessages((prev) => [
          ...prev,
          { role: "assistant", content: "⚠️ Ошибка AI. Попробуй позже." },
        ]);
      } else {
        setChatMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.reply },
        ]);
      }
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: "⚠️ Ошибка соединения с AI сервером." },
      ]);
    }

    setChatLoading(false);
  }

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white text-2xl bg-[#0b0b12]">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b12] relative px-6 py-10 overflow-hidden">
      {/* Background */}
      <div className="absolute top-[-200px] left-[-200px] w-[520px] h-[520px] bg-purple-600/40 blur-[140px] rounded-full animate-pulse"></div>
      <div className="absolute bottom-[-200px] right-[-200px] w-[520px] h-[520px] bg-blue-500/40 blur-[140px] rounded-full animate-pulse"></div>
      <div className="absolute top-[150px] right-[200px] w-[350px] h-[350px] bg-pink-500/30 blur-[140px] rounded-full animate-pulse"></div>

      {/* HEADER */}
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-5">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1 }}
            className="w-20 h-20 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-2xl font-bold text-white shadow-2xl"
          >
            {student.name
              .split(" ")
              .map((n: string) => n[0])
              .join("")}
          </motion.div>

          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-white drop-shadow-2xl">
              {student.name} 🎓
            </h1>
            <p className="text-white/70 text-sm mt-1">
              Class: <b>{student.class}</b> • Parent: <b>{parentName}</b>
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

      {/* GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* PROFILE */}
        <motion.div
          whileHover={{ scale: 1.03 }}
          className="bg-gradient-to-br from-purple-700/30 via-pink-700/30 to-blue-700/30 backdrop-blur-xl border border-white/20 rounded-3xl p-6 shadow-2xl"
        >
          <h2 className="text-2xl font-bold text-white mb-4">👤 Profile</h2>
          <p className="text-white/80">
            <b>Username:</b> {student.username}
          </p>
          <p className="text-white/80">
            <b>Attendance:</b> {student.attendance || 0}%
          </p>
          <p className="text-white/80">
            <b>Average Grade:</b> {avgGrade.toFixed(2)} / 5
          </p>
        </motion.div>

        {/* AI SUMMARY */}
        <motion.div
          whileHover={{ scale: 1.03 }}
          className="bg-gradient-to-br from-yellow-500/30 via-orange-500/30 to-red-500/30 backdrop-blur-xl border border-white/20 rounded-3xl p-6 shadow-2xl"
        >
          <h2 className="text-2xl font-bold text-white mb-4">🤖 AI Tutor</h2>
          <p className="text-white/90 font-semibold">{aiSummary}</p>

          <div className="mt-4 p-3 rounded-xl bg-white/10 border border-white/20">
            <p className="text-white/90 font-bold">📌 Prediction</p>
            <p className="text-white/80 mt-1">{riskMessage}</p>
          </div>
        </motion.div>

        {/* GAMIFICATION */}
        <motion.div
          whileHover={{ scale: 1.03 }}
          className="bg-gradient-to-br from-green-500/30 via-teal-500/30 to-cyan-500/30 backdrop-blur-xl border border-white/20 rounded-3xl p-6 shadow-2xl"
        >
          <h2 className="text-2xl font-bold text-white mb-4">🎮 Level</h2>

          <div className="bg-white/10 border border-white/20 rounded-2xl p-4">
            <p className="text-white font-bold">⭐ Level: {Math.round(avgGrade * 10)}</p>

            <div className="mt-3">
              <p className="text-white/80 text-sm">Progress</p>
              <div className="w-full bg-white/30 rounded-full h-4 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, avgGrade * 20)}%` }}
                  transition={{ duration: 1 }}
                  className="h-4 rounded-full bg-gradient-to-r from-green-400 to-blue-400"
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* GRADES */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.3 }}
          className="md:col-span-2 bg-gradient-to-br from-purple-700/20 via-pink-700/20 to-blue-700/20 backdrop-blur-xl border border-white/20 rounded-3xl p-6 shadow-2xl"
        >
          <h2 className="text-2xl font-bold text-white mb-4">📊 Grades</h2>

          {gradesArray.map((g, i) => (
            <div key={i} className="mb-4">
              <p className="text-white/90 font-semibold flex items-center gap-2">
                <span>{subjectsIcons[g.subject] || "📘"}</span>
                {g.subject} — <b>{g.grade}/5</b>
                <span className="text-white/60 text-sm">({g.percent}%)</span>
              </p>

              <div className="w-full bg-white/30 rounded-full h-4 overflow-hidden relative group cursor-pointer">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${g.percent}%` }}
                  transition={{ duration: 1 }}
                  className={`h-4 rounded-full ${
                    g.grade >= 4
                      ? "bg-gradient-to-r from-green-400 to-emerald-500"
                      : g.grade >= 3
                      ? "bg-gradient-to-r from-yellow-400 to-orange-500"
                      : "bg-gradient-to-r from-red-400 to-pink-600"
                  }`}
                />

                <div className="absolute hidden group-hover:flex top-[-45px] left-0 px-4 py-2 rounded-xl bg-black/70 text-white text-sm border border-white/20 backdrop-blur-xl shadow-xl">
                  {g.subject}: {g.grade}/5 ({g.percent}%)
                </div>
              </div>
            </div>
          ))}
        </motion.div>

        {/* NEWS */}
        <motion.div
          whileHover={{ scale: 1.03 }}
          className="md:col-span-1 bg-gradient-to-br from-pink-500/30 via-purple-500/30 to-blue-500/30 backdrop-blur-xl border border-white/20 rounded-3xl p-6 shadow-2xl"
        >
          <h2 className="text-2xl font-bold text-white mb-4">📰 School News</h2>
          <ul className="text-white/85 space-y-3">
            {schoolNews.map((n, i) => (
              <li
                key={i}
                className="p-3 rounded-2xl bg-white/10 border border-white/20 hover:bg-white/15 transition"
              >
                <p className="font-bold text-white">{n.title}</p>
                <p className="text-white/75 text-sm mt-1">{n.content}</p>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* NOTES */}
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="md:col-span-2 bg-gradient-to-br from-cyan-400/20 via-blue-500/20 to-purple-500/20 backdrop-blur-xl border border-white/20 rounded-3xl p-6 shadow-2xl"
        >
          <h2 className="text-2xl font-bold text-white mb-4">📝 Notes</h2>

          <div className="flex gap-3 mb-4">
            <input
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Write a new note..."
              className="flex-1 px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/50 outline-none focus:ring-2 focus:ring-blue-400"
            />
            <button
              onClick={() => {
                if (!newNote.trim()) return;
                setNotes((prev) => [...prev, "📌 " + newNote.trim()]);
                setNewNote("");
              }}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold hover:opacity-90 transition shadow-lg"
            >
              Add
            </button>
          </div>

          <div className="space-y-2">
            {notes.map((note, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 rounded-2xl bg-white/10 border border-white/20 hover:bg-white/15 transition"
              >
                <p className="text-white/90">{note}</p>

                <button
                  onClick={() => setNotes((prev) => prev.filter((_, idx) => idx !== i))}
                  className="px-3 py-1 rounded-lg bg-red-500/30 border border-red-400/30 text-red-200 hover:bg-red-500/50 transition text-sm"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </motion.div>

        {/* REAL AI CHAT */}
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="md:col-span-1 bg-gradient-to-br from-purple-600/20 via-pink-600/20 to-blue-600/20 backdrop-blur-xl border border-white/20 rounded-3xl p-6 shadow-2xl flex flex-col"
        >
          <h2 className="text-2xl font-bold text-white mb-4">💬 AI Chat</h2>

          <div className="flex-1 overflow-y-auto space-y-3 pr-2 max-h-[320px]">
            {chatMessages.length === 0 && (
              <p className="text-white/70 text-sm">
                Ask AI: "Help me prepare for Physics test"
              </p>
            )}

            {chatMessages.map((m, i) => (
              <div
                key={i}
                className={`p-3 rounded-2xl border ${
                  m.role === "user"
                    ? "bg-blue-500/20 border-blue-400/20 text-white"
                    : "bg-white/10 border-white/20 text-white/90"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{m.content}</p>
              </div>
            ))}

            {chatLoading && (
              <div className="p-3 rounded-2xl bg-white/10 border border-white/20 text-white/70">
                AI is typing...
              </div>
            )}
          </div>

          <div className="flex gap-2 mt-4">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Type your question..."
              className="flex-1 px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/50 outline-none focus:ring-2 focus:ring-purple-400"
            />
            <button
              onClick={handleSendMessage}
              disabled={chatLoading}
              className="px-4 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold hover:opacity-90 transition shadow-lg disabled:opacity-40"
            >
              Send
            </button>
          </div>
        </motion.div>
      </div>

      {/* ACHIEVEMENTS */}
      <div className="mt-10">
        <h2 className="text-3xl font-extrabold text-white mb-6 drop-shadow-xl">
          🏆 Achievements
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {achievementsBase.map((a, i) => (
            <motion.div
              key={i}
              whileHover={{ scale: 1.05 }}
              className="p-4 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-xl shadow-xl flex flex-col items-center text-center"
            >
              <div className="text-4xl">{a.icon}</div>
              <p className="text-white font-bold mt-2">{a.title}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
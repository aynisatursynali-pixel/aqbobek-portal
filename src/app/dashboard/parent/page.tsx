"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import usersData from "@/data/user.json";

type ChildType = {
  id: number;
  username: string;
  password: string;
  name: string;
  class: string;
  grades: Record<string, number>;
  attendance: number;
  stands: string[];
  parentId: number;
};

type ParentType = {
  id: number;
  username: string;
  password: string;
  name: string;
  childrenIds: number[];
};

const weekTips = [
  "📌 Рекомендация: обсудить тайм-менеджмент и распределение нагрузки.",
  "📌 Совет: уделить 30 минут в день на повторение слабых тем.",
  "📌 Важно: больше практики через тесты и задания.",
  "📌 Рекомендация: попросить учителя дать доп. материалы.",
  "📌 Совет: составить план подготовки к СОЧ заранее.",
];

function gradeColor(grade: number) {
  if (grade >= 5) return "bg-green-500/30 border-green-400/40 text-green-200";
  if (grade >= 4) return "bg-yellow-500/25 border-yellow-400/40 text-yellow-100";
  if (grade >= 3) return "bg-orange-500/25 border-orange-400/40 text-orange-100";
  return "bg-red-500/25 border-red-400/40 text-red-100";
}

function calcRisk(avg: number, attendance: number) {
  let risk = 0;

  if (avg < 3.5) risk += 60;
  else if (avg < 4.0) risk += 40;
  else if (avg < 4.5) risk += 20;
  else risk += 10;

  if (attendance < 90) risk += 30;
  else if (attendance < 95) risk += 15;

  if (risk > 95) risk = 95;
  if (risk < 5) risk = 5;

  return risk;
}

export default function ParentDashboard() {
  const router = useRouter();

  const [parent, setParent] = useState<ParentType | null>(null);
  const [selectedChild, setSelectedChild] = useState<ChildType | null>(null);
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);

  const [activeTab, setActiveTab] = useState<
    "overview" | "grades" | "analytics" | "messages"
  >("overview");

  const [message, setMessage] = useState("");
  const [sentMessages, setSentMessages] = useState<string[]>([]);

  // AUTH + LOAD DATA
  useEffect(() => {
    const storedUser = localStorage.getItem("currentUser");

    if (!storedUser) {
      router.push("/login");
      return;
    }

    const currentUser = JSON.parse(storedUser);

    if (currentUser.role !== "parents") {
      router.push("/login");
      return;
    }

    // find parent by username
    const foundParent = usersData.parents.find(
      (p: any) => p.username === currentUser.username
    );

    if (!foundParent) {
      router.push("/login");
      return;
    }

    setParent(foundParent);

    if (foundParent.childrenIds?.length > 0) {
      const firstChildId = foundParent.childrenIds[0];
      setSelectedChildId(firstChildId);

      const child = usersData.students.find((s: any) => s.id === firstChildId);

      if (child) setSelectedChild(child);
    }
  }, [router]);

  // when childId changes
  useEffect(() => {
    if (!parent || !selectedChildId) return;

    const child = usersData.students.find((s: any) => s.id === selectedChildId);
    if (child) setSelectedChild(child);
  }, [selectedChildId, parent]);

  const childrenList = useMemo(() => {
    if (!parent) return [];
    return usersData.students.filter((s: any) =>
      parent.childrenIds.includes(s.id)
    );
  }, [parent]);

  const gradesArray = useMemo(() => {
    if (!selectedChild) return [];
    return Object.entries(selectedChild.grades || {}).map(([subject, grade]) => ({
      subject,
      grade: Number(grade) || 0,
      percent: Math.round(((Number(grade) || 0) / 5) * 100),
    }));
  }, [selectedChild]);

  const avgGrade = useMemo(() => {
    if (!gradesArray.length) return 0;
    return gradesArray.reduce((sum, g) => sum + g.grade, 0) / gradesArray.length;
  }, [gradesArray]);

  const risk = useMemo(() => {
    if (!selectedChild) return 0;
    return calcRisk(avgGrade, selectedChild.attendance || 0);
  }, [avgGrade, selectedChild]);

  const weeklyAISummary = useMemo(() => {
    if (!selectedChild) return "";

    const weakSubjects = gradesArray
      .filter((g) => g.grade <= 3)
      .map((g) => g.subject);

    const strongSubjects = gradesArray
      .filter((g) => g.grade >= 5)
      .map((g) => g.subject);

    const missedLessons = Math.max(0, Math.round((100 - selectedChild.attendance) / 2));

    let summary = `📌 AI-выжимка недели по ученику ${selectedChild.name} (${selectedChild.class})\n\n`;

    if (strongSubjects.length > 0) {
      summary += `✅ Сильные предметы: ${strongSubjects.join(", ")}.\n`;
    } else {
      summary += `🟡 Пока нет предметов с идеальными оценками.\n`;
    }

    if (weakSubjects.length > 0) {
      summary += `⚠️ Рискованные предметы: ${weakSubjects.join(", ")}.\n`;
    } else {
      summary += `🟢 Слабых предметов не найдено.\n`;
    }

    summary += `📍 Посещаемость: ${selectedChild.attendance}%.\n`;
    summary += `📍 Пропущено уроков примерно: ${missedLessons}.\n\n`;

    const randomTip = weekTips[Math.floor(Math.random() * weekTips.length)];
    summary += randomTip;

    return summary;
  }, [selectedChild, gradesArray]);

  const performanceStats = useMemo(() => {
    if (!gradesArray.length)
      return { excellent: 0, good: 0, normal: 0, bad: 0 };

    let excellent = 0;
    let good = 0;
    let normal = 0;
    let bad = 0;

    gradesArray.forEach((g) => {
      if (g.grade >= 5) excellent++;
      else if (g.grade >= 4) good++;
      else if (g.grade >= 3) normal++;
      else bad++;
    });

    return { excellent, good, normal, bad };
  }, [gradesArray]);

  function handleSendMessage() {
    if (!message.trim()) return;

    const msg = `📨 Сообщение учителю: ${message.trim()}`;
    setSentMessages((prev) => [msg, ...prev]);
    setMessage("");
  }

  if (!parent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0b12] text-white text-2xl">
        Loading parent...
      </div>
    );
  }

  if (!selectedChild) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0b12] text-white text-2xl">
        No child found for this parent...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b12] text-white px-6 py-10 relative overflow-hidden">
      {/* Background */}
      <div className="absolute top-[-220px] left-[-220px] w-[520px] h-[520px] bg-purple-600/35 blur-[150px] rounded-full animate-pulse"></div>
      <div className="absolute bottom-[-220px] right-[-220px] w-[520px] h-[520px] bg-blue-500/35 blur-[150px] rounded-full animate-pulse"></div>
      <div className="absolute top-[160px] right-[220px] w-[420px] h-[420px] bg-pink-500/30 blur-[150px] rounded-full animate-pulse"></div>

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-10">
        <div className="flex items-center gap-5">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.9 }}
            className="w-20 h-20 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-2xl font-extrabold shadow-2xl"
          >
            {parent.name
              .split(" ")
              .map((n) => n[0])
              .join("")}
          </motion.div>

          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold">
              👨‍👩‍👦 Parent Dashboard
            </h1>
            <p className="text-white/70 mt-1 text-sm">
              Родитель: <b>{parent.name}</b>
            </p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3 md:items-center">
          <select
            value={selectedChildId || ""}
            onChange={(e) => setSelectedChildId(Number(e.target.value))}
            className="px-4 py-3 rounded-xl bg-white/10 border border-white/20 backdrop-blur-xl outline-none"
          >
            {childrenList.map((c: any) => (
              <option key={c.id} value={c.id} className="text-black">
                {c.name} ({c.class})
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              localStorage.removeItem("currentUser");
              router.push("/login");
            }}
            className="px-6 py-3 rounded-xl bg-white/20 backdrop-blur-xl border border-white/20 hover:bg-white/30 transition font-semibold"
          >
            Logout
          </button>
        </div>
      </div>

      {/* CHILD CARD */}
      <motion.div
        whileHover={{ scale: 1.01 }}
        className="bg-white/5 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl mb-8"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">👧 Ребёнок: {selectedChild.name}</h2>
            <p className="text-white/70 mt-1">
              Класс: <b>{selectedChild.class}</b> • Username:{" "}
              <b>{selectedChild.username}</b>
            </p>
          </div>

          <div className="flex gap-3 flex-wrap">
            <div className="px-4 py-2 rounded-2xl bg-green-500/15 border border-green-400/20">
              <p className="text-sm text-white/70">Средний балл</p>
              <p className="text-xl font-bold text-green-200">
                {avgGrade.toFixed(2)} / 5
              </p>
            </div>

            <div className="px-4 py-2 rounded-2xl bg-blue-500/15 border border-blue-400/20">
              <p className="text-sm text-white/70">Посещаемость</p>
              <p className="text-xl font-bold text-blue-200">
                {selectedChild.attendance}%
              </p>
            </div>

            <div className="px-4 py-2 rounded-2xl bg-red-500/15 border border-red-400/20">
              <p className="text-sm text-white/70">Risk AI</p>
              <p className="text-xl font-bold text-red-200">{risk}%</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* TABS */}
      <div className="flex flex-wrap gap-3 mb-8">
        {[
          { id: "overview", title: "🏠 Overview" },
          { id: "grades", title: "📊 Grades" },
          { id: "analytics", title: "🧠 Analytics AI" },
          { id: "messages", title: "💬 Messages" },
        ].map((t: any) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-5 py-3 rounded-2xl font-semibold transition border backdrop-blur-xl ${
              activeTab === t.id
                ? "bg-gradient-to-r from-blue-600/70 to-purple-600/70 border-white/20 shadow-xl"
                : "bg-white/5 border-white/10 hover:bg-white/10"
            }`}
          >
            {t.title}
          </button>
        ))}
      </div>

      {/* CONTENT */}
      {activeTab === "overview" && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <div className="md:col-span-2 bg-gradient-to-br from-purple-700/25 via-pink-700/20 to-blue-700/20 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">🤖 AI Weekly Summary</h2>
            <pre className="text-white/85 whitespace-pre-wrap text-sm leading-relaxed">
              {weeklyAISummary}
            </pre>
          </div>

          <div className="bg-gradient-to-br from-green-600/20 via-blue-600/15 to-purple-600/15 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">📌 Quick Status</h2>

            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-white/10 border border-white/15">
                <p className="text-white/70 text-sm">Сильные предметы</p>
                <p className="text-white font-bold text-lg">
                  {performanceStats.excellent}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 border border-white/15">
                <p className="text-white/70 text-sm">Хорошие предметы</p>
                <p className="text-white font-bold text-lg">
                  {performanceStats.good}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 border border-white/15">
                <p className="text-white/70 text-sm">Средние</p>
                <p className="text-white font-bold text-lg">
                  {performanceStats.normal}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 border border-white/15">
                <p className="text-white/70 text-sm">Плохие</p>
                <p className="text-red-300 font-bold text-lg">
                  {performanceStats.bad}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === "grades" && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white/5 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl"
        >
          <h2 className="text-2xl font-bold mb-4">📊 Табель успеваемости</h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-white/80 border-b border-white/10">
                  <th className="py-3 px-3">Предмет</th>
                  <th className="py-3 px-3">Оценка</th>
                  <th className="py-3 px-3">Прогресс</th>
                </tr>
              </thead>

              <tbody>
                {gradesArray.map((g, i) => (
                  <tr
                    key={i}
                    className="border-b border-white/5 hover:bg-white/5 transition"
                  >
                    <td className="py-3 px-3 font-semibold">{g.subject}</td>

                    <td className="py-3 px-3">
                      <span
                        className={`px-3 py-1 rounded-xl border text-sm font-bold ${gradeColor(
                          g.grade
                        )}`}
                      >
                        {g.grade}/5
                      </span>
                    </td>

                    <td className="py-3 px-3">
                      <div className="w-full bg-white/10 rounded-full h-4 overflow-hidden border border-white/10">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${g.percent}%` }}
                          transition={{ duration: 0.8 }}
                          className={`h-4 ${
                            g.grade >= 5
                              ? "bg-gradient-to-r from-green-400 to-emerald-500"
                              : g.grade >= 4
                              ? "bg-gradient-to-r from-yellow-400 to-orange-500"
                              : "bg-gradient-to-r from-red-500 to-pink-600"
                          }`}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {activeTab === "analytics" && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <div className="md:col-span-2 bg-gradient-to-br from-blue-700/20 via-purple-700/20 to-pink-700/20 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">🧠 Early Warning System</h2>

            {risk >= 70 ? (
              <div className="p-4 rounded-2xl bg-red-500/15 border border-red-400/25">
                <p className="font-bold text-red-200 text-lg">
                  🚨 Высокий риск: {risk}%
                </p>
                <p className="text-white/80 mt-2 text-sm">
                  AI считает, что ребёнку нужна срочная помощь по слабым предметам.
                </p>
              </div>
            ) : risk >= 40 ? (
              <div className="p-4 rounded-2xl bg-yellow-500/15 border border-yellow-400/25">
                <p className="font-bold text-yellow-100 text-lg">
                  🟡 Средний риск: {risk}%
                </p>
                <p className="text-white/80 mt-2 text-sm">
                  Рекомендуется усилить контроль и расписание подготовки.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-green-500/15 border border-green-400/25">
                <p className="font-bold text-green-200 text-lg">
                  🟢 Низкий риск: {risk}%
                </p>
                <p className="text-white/80 mt-2 text-sm">
                  Успеваемость стабильная, всё идет хорошо.
                </p>
              </div>
            )}

            <div className="mt-6 p-4 rounded-2xl bg-white/10 border border-white/15">
              <p className="text-white font-bold">📍 AI Предложение</p>
              <p className="text-white/80 text-sm mt-2">
                На основе оценок и посещаемости система рекомендует:
              </p>
              <ul className="list-disc pl-6 text-white/80 text-sm mt-2 space-y-1">
                <li>Закрепить слабые темы через практику</li>
                <li>Повторять по 20-30 минут ежедневно</li>
                <li>Следить за посещаемостью</li>
                <li>Обсудить мотивацию и цели</li>
              </ul>
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-600/20 via-blue-600/20 to-green-600/20 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">📈 Stats</h2>

            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-white/10 border border-white/15">
                <p className="text-white/70 text-sm">Средний балл</p>
                <p className="text-white font-bold text-xl">
                  {avgGrade.toFixed(2)}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 border border-white/15">
                <p className="text-white/70 text-sm">Лучших предметов</p>
                <p className="text-green-200 font-bold text-xl">
                  {performanceStats.excellent}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 border border-white/15">
                <p className="text-white/70 text-sm">Слабых предметов</p>
                <p className="text-red-200 font-bold text-xl">
                  {performanceStats.bad}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 border border-white/15">
                <p className="text-white/70 text-sm">Посещаемость</p>
                <p className="text-blue-200 font-bold text-xl">
                  {selectedChild.attendance}%
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === "messages" && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          <div className="bg-gradient-to-br from-blue-700/20 via-purple-700/20 to-pink-700/20 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">💬 Связь со школой</h2>

            <p className="text-white/80 text-sm mb-4">
              Здесь родитель может написать учителю или администрации.
              (В демо-версии сообщения сохраняются локально)
            </p>

            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Напишите сообщение..."
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none placeholder-white/50 focus:ring-2 focus:ring-purple-500"
            />

            <button
              onClick={handleSendMessage}
              className="mt-4 w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 font-bold hover:opacity-90 transition shadow-xl"
            >
              Send Message
            </button>

            <div className="mt-6 p-4 rounded-2xl bg-white/10 border border-white/15">
              <p className="text-white font-bold">📌 AI Подсказка</p>
              <p className="text-white/80 text-sm mt-2">
                Если риск высокий — лучше написать учителю и попросить рекомендации.
              </p>
            </div>
          </div>

          <div className="bg-white/5 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">📨 История сообщений</h2>

            {sentMessages.length === 0 ? (
              <p className="text-white/70 text-sm">
                Пока нет отправленных сообщений.
              </p>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                {sentMessages.map((m, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-2xl bg-white/10 border border-white/15"
                  >
                    <p className="text-white/90 text-sm whitespace-pre-wrap">{m}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
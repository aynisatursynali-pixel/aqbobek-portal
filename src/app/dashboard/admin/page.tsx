"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import usersData from "@/data/user.json";

type NotificationType = {
  id: number;
  title: string;
  content: string;
  targetClass: string; // "ALL" or "10A" or "10"
  date: string;
  type: "news" | "warning" | "event";
};

type ScheduleType = {
  id: number;
  title: string;
  day: string;
  time: string;
  classTarget: string;
  teacher: string;
  room: string;
  type: "lesson" | "event" | "exam";
};

function getGradeCategory(avg: number) {
  if (avg >= 4.6) return "excellent";
  if (avg >= 4.0) return "good";
  if (avg >= 3.0) return "average";
  return "bad";
}

export default function AdminDashboard() {
  const router = useRouter();

  const [admin, setAdmin] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<
    "radar" | "notifications" | "schedule" | "analytics"
  >("radar");

  const [notifications, setNotifications] = useState<NotificationType[]>([]);
  const [schedule, setSchedule] = useState<ScheduleType[]>([]);

  const [newNotifTitle, setNewNotifTitle] = useState("");
  const [newNotifContent, setNewNotifContent] = useState("");
  const [newNotifTarget, setNewNotifTarget] = useState("ALL");
  const [newNotifType, setNewNotifType] = useState<"news" | "warning" | "event">(
    "news"
  );

  const [newScheduleTitle, setNewScheduleTitle] = useState("");
  const [newScheduleDay, setNewScheduleDay] = useState("Monday");
  const [newScheduleTime, setNewScheduleTime] = useState("08:00 - 08:45");
  const [newScheduleClass, setNewScheduleClass] = useState("10A");
  const [newScheduleTeacher, setNewScheduleTeacher] = useState("Teacher");
  const [newScheduleRoom, setNewScheduleRoom] = useState("101");
  const [newScheduleType, setNewScheduleType] = useState<
    "lesson" | "event" | "exam"
  >("lesson");

  // AUTH
  useEffect(() => {
    const storedUser = localStorage.getItem("currentUser");

    if (!storedUser) {
      router.push("/login");
      return;
    }

    const currentUser = JSON.parse(storedUser);

    if (currentUser.role !== "admins") {
      router.push("/login");
      return;
    }

    const foundAdmin = usersData.admins.find(
      (a: any) => a.username === currentUser.username
    );

    if (!foundAdmin) {
      router.push("/login");
      return;
    }

    setAdmin(foundAdmin);

    // Load notifications
    const savedNotifs = JSON.parse(
      localStorage.getItem("school_notifications") || "[]"
    );
    setNotifications(savedNotifs);

    // Load schedule
    const savedSchedule = JSON.parse(
      localStorage.getItem("school_schedule") || "[]"
    );
    setSchedule(savedSchedule);
  }, [router]);

  // SAVE notifications
  useEffect(() => {
    localStorage.setItem("school_notifications", JSON.stringify(notifications));
  }, [notifications]);

  // SAVE schedule
  useEffect(() => {
    localStorage.setItem("school_schedule", JSON.stringify(schedule));
  }, [schedule]);

  const allStudents = useMemo(() => {
    return usersData.students || [];
  }, []);

  const allTeachers = useMemo(() => {
    return usersData.teachers || [];
  }, []);

  const allClasses = useMemo(() => {
    const classes = Array.from(new Set(allStudents.map((s: any) => s.class)));
    return classes.sort();
  }, [allStudents]);

  // GLOBAL RADAR: class averages
  const classRadar = useMemo(() => {
    return allClasses.map((cls: string) => {
      const classStudents = allStudents.filter((s: any) => s.class === cls);

      const avgs = classStudents.map((s: any) => {
        const grades = Object.values(s.grades || {}).map((g: any) => Number(g) || 0);
        const avg =
          grades.length > 0
            ? grades.reduce((a: number, b: number) => a + b, 0) / grades.length
            : 0;
        return avg;
      });

      const classAvg =
        avgs.length > 0 ? avgs.reduce((a: number, b: number) => a + b, 0) / avgs.length : 0;

      const attendanceAvg =
        classStudents.reduce((sum: number, s: any) => sum + (Number(s.attendance) || 0), 0) /
        Math.max(1, classStudents.length);

      return {
        class: cls,
        studentsCount: classStudents.length,
        avgGrade: Number(classAvg.toFixed(2)),
        avgAttendance: Number(attendanceAvg.toFixed(1)),
        category: getGradeCategory(classAvg),
      };
    });
  }, [allStudents, allClasses]);

  // SUBJECT RADAR
  const subjectRadar = useMemo(() => {
    const subjectsSet = new Set<string>();

    allStudents.forEach((s: any) => {
      Object.keys(s.grades || {}).forEach((sub) => subjectsSet.add(sub));
    });

    const subjects = Array.from(subjectsSet);

    return subjects.map((sub) => {
      const values: number[] = [];

      allStudents.forEach((s: any) => {
        if (s.grades && s.grades[sub] !== undefined) {
          values.push(Number(s.grades[sub]) || 0);
        }
      });

      const avg =
        values.length > 0
          ? values.reduce((a, b) => a + b, 0) / values.length
          : 0;

      return {
        subject: sub,
        avg: Number(avg.toFixed(2)),
        category: getGradeCategory(avg),
      };
    });
  }, [allStudents]);

  // School Stats
  const schoolStats = useMemo(() => {
    const allAvg = allStudents.map((s: any) => {
      const g = Object.values(s.grades || {}).map((x: any) => Number(x) || 0);
      return g.length ? g.reduce((a: number, b: number) => a + b, 0) / g.length : 0;
    });

    const avgGrade =
      allAvg.length > 0 ? allAvg.reduce((a, b) => a + b, 0) / allAvg.length : 0;

    const avgAttendance =
      allStudents.reduce((sum: number, s: any) => sum + (Number(s.attendance) || 0), 0) /
      Math.max(1, allStudents.length);

    return {
      students: allStudents.length,
      teachers: allTeachers.length,
      avgGrade: Number(avgGrade.toFixed(2)),
      avgAttendance: Number(avgAttendance.toFixed(1)),
    };
  }, [allStudents, allTeachers]);

  function notifBadge(type: string) {
    if (type === "news") return "bg-blue-500/25 border-blue-400/30 text-blue-200";
    if (type === "warning") return "bg-red-500/25 border-red-400/30 text-red-200";
    return "bg-green-500/25 border-green-400/30 text-green-200";
  }

  function radarBadge(cat: string) {
    if (cat === "excellent") return "bg-green-500/25 border-green-400/30 text-green-200";
    if (cat === "good") return "bg-yellow-500/25 border-yellow-400/30 text-yellow-200";
    if (cat === "average") return "bg-orange-500/25 border-orange-400/30 text-orange-200";
    return "bg-red-500/25 border-red-400/30 text-red-200";
  }

  function scheduleBadge(type: string) {
    if (type === "lesson") return "bg-blue-500/25 border-blue-400/30 text-blue-200";
    if (type === "exam") return "bg-red-500/25 border-red-400/30 text-red-200";
    return "bg-purple-500/25 border-purple-400/30 text-purple-200";
  }

  function createNotification() {
    if (!newNotifTitle.trim() || !newNotifContent.trim()) return;

    const notif: NotificationType = {
      id: Date.now(),
      title: newNotifTitle.trim(),
      content: newNotifContent.trim(),
      targetClass: newNotifTarget,
      date: new Date().toLocaleString(),
      type: newNotifType,
    };

    setNotifications((prev) => [notif, ...prev]);

    setNewNotifTitle("");
    setNewNotifContent("");
  }

  function createSchedule() {
    if (!newScheduleTitle.trim()) return;

    const item: ScheduleType = {
      id: Date.now(),
      title: newScheduleTitle.trim(),
      day: newScheduleDay,
      time: newScheduleTime,
      classTarget: newScheduleClass,
      teacher: newScheduleTeacher,
      room: newScheduleRoom,
      type: newScheduleType,
    };

    setSchedule((prev) => [item, ...prev]);

    setNewScheduleTitle("");
    setNewScheduleRoom("101");
  }

  if (!admin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0b12] text-white text-2xl">
        Loading admin...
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
            className="w-20 h-20 rounded-full bg-gradient-to-r from-red-500 to-purple-600 flex items-center justify-center text-2xl font-extrabold shadow-2xl"
          >
            🛡
          </motion.div>

          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold">
              Administration Dashboard
            </h1>
            <p className="text-white/70 mt-1 text-sm">
              Администратор: <b>{admin.name}</b>
            </p>
          </div>
        </div>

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

      {/* STATS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
        <motion.div
          whileHover={{ scale: 1.03 }}
          className="p-6 rounded-3xl bg-white/5 border border-white/15 backdrop-blur-2xl shadow-2xl"
        >
          <p className="text-white/70 text-sm">👨‍🎓 Students</p>
          <p className="text-3xl font-extrabold">{schoolStats.students}</p>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.03 }}
          className="p-6 rounded-3xl bg-white/5 border border-white/15 backdrop-blur-2xl shadow-2xl"
        >
          <p className="text-white/70 text-sm">👩‍🏫 Teachers</p>
          <p className="text-3xl font-extrabold">{schoolStats.teachers}</p>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.03 }}
          className="p-6 rounded-3xl bg-white/5 border border-white/15 backdrop-blur-2xl shadow-2xl"
        >
          <p className="text-white/70 text-sm">📊 Avg Grade</p>
          <p className="text-3xl font-extrabold">{schoolStats.avgGrade}</p>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.03 }}
          className="p-6 rounded-3xl bg-white/5 border border-white/15 backdrop-blur-2xl shadow-2xl"
        >
          <p className="text-white/70 text-sm">📍 Attendance</p>
          <p className="text-3xl font-extrabold">{schoolStats.avgAttendance}%</p>
        </motion.div>
      </div>

      {/* TABS */}
      <div className="flex flex-wrap gap-3 mb-8">
        {[
          { id: "radar", title: "🌍 Global Radar" },
          { id: "notifications", title: "📢 Notifications Center" },
          { id: "schedule", title: "📅 Schedule Builder" },
          { id: "analytics", title: "🧠 School Analytics AI" },
        ].map((t: any) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-5 py-3 rounded-2xl font-semibold transition border backdrop-blur-xl ${
              activeTab === t.id
                ? "bg-gradient-to-r from-red-600/70 to-purple-600/70 border-white/20 shadow-xl"
                : "bg-white/5 border-white/10 hover:bg-white/10"
            }`}
          >
            {t.title}
          </button>
        ))}
      </div>

      {/* RADAR */}
      {activeTab === "radar" && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {/* CLASS RADAR */}
          <div className="bg-gradient-to-br from-blue-700/20 via-purple-700/20 to-pink-700/20 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">📌 Качество по классам</h2>

            <div className="space-y-3">
              {classRadar.map((c: any) => (
                <div
                  key={c.class}
                  className="p-4 rounded-2xl bg-white/10 border border-white/15 flex justify-between items-center hover:bg-white/15 transition"
                >
                  <div>
                    <p className="font-bold text-lg">{c.class}</p>
                    <p className="text-white/70 text-sm">
                      Students: {c.studentsCount} • Attendance: {c.avgAttendance}%
                    </p>
                  </div>

                  <div className="text-right">
                    <span
                      className={`px-3 py-1 rounded-xl border text-sm font-bold ${radarBadge(
                        c.category
                      )}`}
                    >
                      AVG {c.avgGrade}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SUBJECT RADAR */}
          <div className="bg-gradient-to-br from-green-700/20 via-blue-700/20 to-purple-700/20 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">📚 Качество по предметам</h2>

            <div className="space-y-3">
              {subjectRadar.map((s: any) => (
                <div
                  key={s.subject}
                  className="p-4 rounded-2xl bg-white/10 border border-white/15 flex justify-between items-center hover:bg-white/15 transition"
                >
                  <div>
                    <p className="font-bold text-lg">{s.subject}</p>
                    <p className="text-white/70 text-sm">Средний балл школы</p>
                  </div>

                  <div className="text-right">
                    <span
                      className={`px-3 py-1 rounded-xl border text-sm font-bold ${radarBadge(
                        s.category
                      )}`}
                    >
                      AVG {s.avg}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* NOTIFICATIONS */}
      {activeTab === "notifications" && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {/* CREATE */}
          <div className="bg-gradient-to-br from-purple-700/20 via-pink-700/20 to-blue-700/20 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">📢 Создать уведомление</h2>

            <input
              value={newNotifTitle}
              onChange={(e) => setNewNotifTitle(e.target.value)}
              placeholder="Заголовок..."
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none placeholder-white/50 focus:ring-2 focus:ring-purple-500 mb-3"
            />

            <textarea
              value={newNotifContent}
              onChange={(e) => setNewNotifContent(e.target.value)}
              placeholder="Текст уведомления..."
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none placeholder-white/50 focus:ring-2 focus:ring-purple-500 mb-3 min-h-[120px]"
            />

            <div className="grid grid-cols-2 gap-3 mb-4">
              <select
                value={newNotifTarget}
                onChange={(e) => setNewNotifTarget(e.target.value)}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none"
              >
                <option value="ALL" className="text-black">
                  ALL SCHOOL
                </option>
                <option value="10" className="text-black">
                  Only 10 grades
                </option>
                <option value="11" className="text-black">
                  Only 11 grades
                </option>

                {allClasses.map((cls) => (
                  <option key={cls} value={cls} className="text-black">
                    Only {cls}
                  </option>
                ))}
              </select>

              <select
                value={newNotifType}
                onChange={(e) => setNewNotifType(e.target.value as any)}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none"
              >
                <option value="news" className="text-black">
                  📰 News
                </option>
                <option value="warning" className="text-black">
                  ⚠️ Warning
                </option>
                <option value="event" className="text-black">
                  🎉 Event
                </option>
              </select>
            </div>

            <button
              onClick={createNotification}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 font-bold hover:opacity-90 transition shadow-xl"
            >
              Publish Notification
            </button>

            <div className="mt-5 p-4 rounded-2xl bg-white/10 border border-white/15">
              <p className="font-bold">📌 Как работает таргетинг?</p>
              <p className="text-white/75 text-sm mt-2">
                Уведомление можно отправить всем, только параллели (10/11) или конкретному классу.
                Ученики увидят это на своей странице News.
              </p>
            </div>
          </div>

          {/* LIST */}
          <div className="bg-white/5 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">📬 Лента уведомлений</h2>

            {notifications.length === 0 ? (
              <p className="text-white/70 text-sm">
                Пока нет уведомлений. Создай первое событие.
              </p>
            ) : (
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-2">
                {notifications.map((n) => (
                  <motion.div
                    key={n.id}
                    whileHover={{ scale: 1.01 }}
                    className="p-4 rounded-2xl bg-white/10 border border-white/15 hover:bg-white/15 transition"
                  >
                    <div className="flex justify-between items-center gap-3">
                      <p className="font-bold text-lg">{n.title}</p>
                      <span
                        className={`px-3 py-1 rounded-xl border text-xs font-bold ${notifBadge(
                          n.type
                        )}`}
                      >
                        {n.type.toUpperCase()}
                      </span>
                    </div>

                    <p className="text-white/80 text-sm mt-2">{n.content}</p>

                    <div className="flex justify-between text-xs text-white/60 mt-3">
                      <p>🎯 Target: {n.targetClass}</p>
                      <p>{n.date}</p>
                    </div>

                    <button
                      onClick={() =>
                        setNotifications((prev) => prev.filter((x) => x.id !== n.id))
                      }
                      className="mt-3 px-4 py-2 rounded-xl bg-red-500/20 border border-red-400/20 text-red-200 hover:bg-red-500/40 transition text-sm font-bold"
                    >
                      Delete
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* SCHEDULE */}
      {activeTab === "schedule" && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {/* BUILDER */}
          <div className="bg-gradient-to-br from-blue-700/20 via-purple-700/20 to-pink-700/20 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">📅 Создание расписания</h2>

            <input
              value={newScheduleTitle}
              onChange={(e) => setNewScheduleTitle(e.target.value)}
              placeholder="Название урока/мероприятия..."
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none placeholder-white/50 focus:ring-2 focus:ring-blue-500 mb-3"
            />

            <div className="grid grid-cols-2 gap-3 mb-3">
              <select
                value={newScheduleDay}
                onChange={(e) => setNewScheduleDay(e.target.value)}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none"
              >
                {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((d) => (
                  <option key={d} value={d} className="text-black">
                    {d}
                  </option>
                ))}
              </select>

              <select
                value={newScheduleTime}
                onChange={(e) => setNewScheduleTime(e.target.value)}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none"
              >
                {[
                  "08:00 - 08:45",
                  "08:55 - 09:40",
                  "09:50 - 10:35",
                  "10:45 - 11:30",
                  "11:40 - 12:25",
                  "12:35 - 13:20",
                  "13:30 - 14:15",
                ].map((t) => (
                  <option key={t} value={t} className="text-black">
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <select
                value={newScheduleClass}
                onChange={(e) => setNewScheduleClass(e.target.value)}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none"
              >
                {allClasses.map((cls) => (
                  <option key={cls} value={cls} className="text-black">
                    {cls}
                  </option>
                ))}
              </select>

              <select
                value={newScheduleType}
                onChange={(e) => setNewScheduleType(e.target.value as any)}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none"
              >
                <option value="lesson" className="text-black">
                  📘 Lesson
                </option>
                <option value="exam" className="text-black">
                  📝 Exam
                </option>
                <option value="event" className="text-black">
                  🎉 Event
                </option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <input
                value={newScheduleTeacher}
                onChange={(e) => setNewScheduleTeacher(e.target.value)}
                placeholder="Teacher name..."
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none placeholder-white/50 focus:ring-2 focus:ring-blue-500"
              />

              <input
                value={newScheduleRoom}
                onChange={(e) => setNewScheduleRoom(e.target.value)}
                placeholder="Room..."
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none placeholder-white/50 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              onClick={createSchedule}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 font-bold hover:opacity-90 transition shadow-xl"
            >
              Add to Schedule
            </button>

            <div className="mt-5 p-4 rounded-2xl bg-white/10 border border-white/15">
              <p className="font-bold">📌 Как это работает?</p>
              <p className="text-white/75 text-sm mt-2">
                Админ может добавлять уроки/экзамены/мероприятия. Дальше учителя и ученики
                могут получать расписание по своим классам.
              </p>
            </div>
          </div>

          {/* LIST */}
          <div className="bg-white/5 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">🗓️ Текущее расписание</h2>

            {schedule.length === 0 ? (
              <p className="text-white/70 text-sm">
                Пока расписание пустое. Добавь первый урок.
              </p>
            ) : (
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-2">
                {schedule.map((s) => (
                  <motion.div
                    key={s.id}
                    whileHover={{ scale: 1.01 }}
                    className="p-4 rounded-2xl bg-white/10 border border-white/15 hover:bg-white/15 transition"
                  >
                    <div className="flex justify-between items-center gap-3">
                      <p className="font-bold text-lg">{s.title}</p>
                      <span
                        className={`px-3 py-1 rounded-xl border text-xs font-bold ${scheduleBadge(
                          s.type
                        )}`}
                      >
                        {s.type.toUpperCase()}
                      </span>
                    </div>

                    <p className="text-white/80 text-sm mt-2">
                      📍 {s.day} • ⏰ {s.time} • 🏫 {s.classTarget}
                    </p>
                    <p className="text-white/70 text-sm mt-1">
                      👩‍🏫 {s.teacher} • 🚪 Room {s.room}
                    </p>

                    <button
                      onClick={() => setSchedule((prev) => prev.filter((x) => x.id !== s.id))}
                      className="mt-3 px-4 py-2 rounded-xl bg-red-500/20 border border-red-400/20 text-red-200 hover:bg-red-500/40 transition text-sm font-bold"
                    >
                      Delete
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* AI ANALYTICS */}
      {activeTab === "analytics" && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-gradient-to-br from-purple-700/20 via-blue-700/20 to-green-700/20 border border-white/15 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl"
        >
          <h2 className="text-3xl font-bold mb-4">🧠 AI School Analytics</h2>

          <div className="p-5 rounded-3xl bg-white/10 border border-white/15">
            <p className="text-white/90 font-bold text-lg">
              📌 Сводка по школе:
            </p>

            <ul className="list-disc pl-6 mt-3 text-white/80 space-y-2">
              <li>
                Средний балл по школе: <b>{schoolStats.avgGrade}</b>
              </li>
              <li>
                Средняя посещаемость: <b>{schoolStats.avgAttendance}%</b>
              </li>
              <li>
                Самый сильный предмет:{" "}
                <b>
                  {subjectRadar.sort((a, b) => b.avg - a.avg)[0]?.subject || "N/A"}
                </b>
              </li>
              <li>
                Самый слабый предмет:{" "}
                <b>
                  {subjectRadar.sort((a, b) => a.avg - b.avg)[0]?.subject || "N/A"}
                </b>
              </li>
              <li>
                Самый сильный класс:{" "}
                <b>{classRadar.sort((a, b) => b.avgGrade - a.avgGrade)[0]?.class || "N/A"}</b>
              </li>
              <li>
                Самый слабый класс:{" "}
                <b>{classRadar.sort((a, b) => a.avgGrade - b.avgGrade)[0]?.class || "N/A"}</b>
              </li>
            </ul>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 rounded-3xl bg-white/10 border border-white/15">
              <p className="text-white/80 text-sm">🚨 Risk Zone Classes</p>
              <p className="text-2xl font-extrabold text-red-200 mt-2">
                {classRadar.filter((c) => c.avgGrade < 3.5).length}
              </p>
              <p className="text-white/70 text-sm mt-2">
                Классы с низкой успеваемостью.
              </p>
            </div>

            <div className="p-5 rounded-3xl bg-white/10 border border-white/15">
              <p className="text-white/80 text-sm">🏆 Top Classes</p>
              <p className="text-2xl font-extrabold text-green-200 mt-2">
                {classRadar.filter((c) => c.avgGrade >= 4.5).length}
              </p>
              <p className="text-white/70 text-sm mt-2">
                Классы с высоким уровнем знаний.
              </p>
            </div>

            <div className="p-5 rounded-3xl bg-white/10 border border-white/15">
              <p className="text-white/80 text-sm">📌 Weak Subjects</p>
              <p className="text-2xl font-extrabold text-orange-200 mt-2">
                {subjectRadar.filter((s) => s.avg < 3.7).length}
              </p>
              <p className="text-white/70 text-sm mt-2">
                Предметы, где нужна срочная стратегия.
              </p>
            </div>
          </div>

          <div className="mt-6 p-5 rounded-3xl bg-white/10 border border-white/15">
            <p className="font-bold text-white text-lg">💡 AI Recommendation</p>
            <p className="text-white/80 text-sm mt-2 leading-relaxed">
              На основе данных система предлагает: усилить контроль в слабых классах,
              добавить дополнительные консультации по слабым предметам и ввести мотивационную
              программу (ачивки, рейтинги, бонусы). Также рекомендуется повысить посещаемость
              через индивидуальные уведомления родителям.
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
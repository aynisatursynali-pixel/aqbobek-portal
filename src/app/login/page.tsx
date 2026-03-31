"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import rawUsersData from "@/data/user.json";

// Типизируем как any
const usersData: any = rawUsersData;

const roles = [
  { name: "Student", emoji: "🎓" },
  { name: "Teacher", emoji: "👩‍🏫" },
  { name: "Parent", emoji: "👨‍👩‍👧" },
  { name: "Admin", emoji: "🛡️" },
];

export default function LoginPage() {
  const [selectedRole, setSelectedRole] = useState("Student");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleLogin = () => {
    setError("");

    // Получаем всех пользователей из localStorage
    const storedUsers = localStorage.getItem("users");
    const users = storedUsers ? JSON.parse(storedUsers) : [];

    // Карта ролей
    const roleKeyMap: Record<string, string> = {
      Student: "students",
      Teacher: "teachers",
      Parent: "parents",
      Admin: "admins",
    };
    const roleKey = roleKeyMap[selectedRole];

    // Ищем пользователя среди локальных зарегистрированных
    let foundUser = users.find(
      (u: any) => u.role === roleKey && u.username === username && u.password === password
    );

    // Если не нашли в localStorage, ищем в user.json
    if (!foundUser) {
      const roleUsers = usersData[roleKey];
      foundUser = roleUsers?.find(
        (u: any) => u.username === username && u.password === password
      );
    }

    if (!foundUser) {
      setError("Username or password is incorrect");
      return;
    }

    // Сохраняем текущего пользователя
    localStorage.setItem(
      "currentUser",
      JSON.stringify({
        role: roleKey,
        id: foundUser.id,
        username: foundUser.username,
      })
    );

    // Переход на нужный дашборд
    if (roleKey === "students") router.push("/dashboard/student");
    else if (roleKey === "teachers") router.push("/dashboard/teacher");
    else if (roleKey === "parents") router.push("/dashboard/parent");
    else if (roleKey === "admins") router.push("/dashboard/admin");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0b12] relative overflow-hidden px-4">
      {/* фон */}
      <div className="absolute top-[-200px] left-[-200px] w-[500px] h-[500px] bg-purple-600/30 blur-[120px] rounded-full"></div>
      <div className="absolute bottom-[-200px] right-[-200px] w-[500px] h-[500px] bg-blue-500/30 blur-[120px] rounded-full"></div>

      <div className="relative w-full max-w-md p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl shadow-2xl">
        <h1 className="text-3xl font-bold text-white text-center">Aqbobek Lyceum</h1>
        <p className="text-center text-white/60 mt-2">Smart School Portal Login</p>

        {/* выбор роли */}
        <div className="grid grid-cols-2 gap-3 mt-6">
          {roles.map((role) => (
            <button
              key={role.name}
              onClick={() => setSelectedRole(role.name)}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border transition font-medium
                ${
                  selectedRole === role.name
                    ? "bg-blue-600/80 border-blue-400 text-white shadow-lg"
                    : "bg-white/5 border-white/10 text-white/80 hover:bg-white/10"
                }`}
            >
              <span>{role.emoji}</span>
              <span>{role.name}</span>
            </button>
          ))}
        </div>

        <div className="mt-6 space-y-4">
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="password"
            placeholder="Password (min 8 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {error && <p className="text-red-400 text-center mt-2">{error}</p>}

        <button
          onClick={handleLogin}
          className="w-full mt-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold hover:opacity-90 transition shadow-lg"
        >
          Login as {selectedRole}
        </button>
      </div>
    </div>
  );
}
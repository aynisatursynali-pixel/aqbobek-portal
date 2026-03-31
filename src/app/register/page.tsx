"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [className, setClassName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const handleRegister = () => {
    setError("");

    // Проверка всех полей
    if (!name || !username || !className || !password || !confirmPassword) {
      setError("Заполните все поля!");
      return;
    }

    // Проверка длины пароля
    if (password.length < 8) {
      setError("Пароль должен быть не менее 8 символов!");
      return;
    }

    // Проверка совпадения паролей
    if (password !== confirmPassword) {
      setError("Пароли не совпадают!");
      return;
    }

    // Получаем текущий массив пользователей из localStorage
    const storedUsers = localStorage.getItem("users");
    const users = storedUsers ? JSON.parse(storedUsers) : [];

    // Проверка уникальности username
    if (users.find((u: any) => u.username === username)) {
      setError("Пользователь с таким логином уже существует!");
      return;
    }

    const id = Date.now();
    const initialGrades = { Math: 0, English: 0, Physics: 0, Chemistry: 0 };

    const newUser = {
      id,
      name,
      username,
      class: className,
      password,
      role: "students",
      grades: initialGrades
    };

    users.push(newUser);
    localStorage.setItem("users", JSON.stringify(users));
    localStorage.setItem("currentUser", JSON.stringify(newUser));

    alert("Регистрация прошла успешно!");
    router.push("/login");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0b12] relative overflow-hidden px-4">
      {/* фон */}
      <div className="absolute top-[-200px] left-[-200px] w-[500px] h-[500px] bg-purple-600/30 blur-[120px] rounded-full"></div>
      <div className="absolute bottom-[-200px] right-[-200px] w-[500px] h-[500px] bg-blue-500/30 blur-[120px] rounded-full"></div>

      <div className="relative w-full max-w-md p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl shadow-2xl">
        <h1 className="text-3xl font-bold text-white text-center">Aqbobek Lyceum</h1>
        <p className="text-center text-white/60 mt-2">Smart School Portal Registration</p>

        <div className="mt-6 space-y-4">
          <input
            type="text"
            placeholder="Имя и Фамилия"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            placeholder="Логин"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            placeholder="Класс"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="password"
            placeholder="Пароль (минимум 8 символов)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="password"
            placeholder="Подтвердите пароль"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {error && <p className="text-red-400 text-center mt-2">{error}</p>}

        <button
          onClick={handleRegister}
          className="w-full mt-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold hover:opacity-90 transition shadow-lg"
        >
          Зарегистрироваться
        </button>
      </div>
    </div>
  );
}
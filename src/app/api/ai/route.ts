import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { messages, student } = await req.json();
    const userPrompt = messages[messages.length - 1].content;
    
    // Берем ключ из твоего .env.local
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({ reply: "Ошибка: Ключ API не найден в .env.local" });
    }

    // ИСПРАВЛЕННЫЙ URL: используем v1 вместо v1beta
    const API_URL = `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ 
            text: `Ты школьный помощник. Студент: ${student.name}. Будь кратким. Вопрос: ${userPrompt}` 
          }]
        }]
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      // Если всё равно ошибка, выводим её текст в чат, чтобы понять причину
      console.error("Google API Error:", data);
      return NextResponse.json({ 
        reply: `Ошибка: ${data.error?.message || "Не удалось подключиться к AI"}` 
      });
    }

    const aiReply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Я не смог придумать ответ.";
    return NextResponse.json({ reply: aiReply });

  } catch (err) {
    console.error("Server Error:", err);
    return NextResponse.json({ reply: "Произошла системная ошибка на сервере." });
  }
}
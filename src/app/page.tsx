"use client";

import { useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";

const ANIMATION_DURATION = 1;
const ANIMATION_DURATION_SLOW = 1.5;


const fadeInLeft = {
  initial: { x: -100, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  transition: { duration: ANIMATION_DURATION },
};

const fadeInRight = {
  initial: { x: 100, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  transition: { duration: ANIMATION_DURATION },
};

const fadeIn = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: ANIMATION_DURATION_SLOW },
};


function AnimatedButton({
  href,
  variant = "primary",
  children,
}: {
  href: string;
  variant?: "primary" | "secondary";
  children: React.ReactNode;
}) {
  const baseClasses =
    "px-6 py-3 rounded-xl font-semibold shadow-lg transition";
  const variantClasses =
    variant === "primary"
      ? "bg-white text-blue-600 hover:bg-white/90"
      : "bg-blue-600 text-white hover:bg-blue-500";

  return (
    <Link href={href}>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={`${baseClasses} ${variantClasses}`}
      >
        {children}
      </motion.button>
    </Link>
  );
}


function BackgroundBlobs() {
  return (
    <>
      <div
        className="absolute top-[-200px] left-[-150px] w-[600px] h-[600px] bg-pink-400/30 blur-[150px] rounded-full animate-pulse"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-[-200px] right-[-150px] w-[600px] h-[600px] bg-yellow-400/30 blur-[150px] rounded-full animate-pulse"
        aria-hidden="true"
      />
    </>
  );
}


function HeroContent() {
  return (
    <motion.div {...fadeInLeft} className="text-white max-w-lg space-y-6">
      <h1 className="text-5xl font-extrabold tracking-tight drop-shadow-lg">
        Aqbobek Lyceum
      </h1>
      <p className="text-lg text-white/80 drop-shadow-md">
        Добро пожаловать в наш Smart School Portal! Здесь вы сможете
        отслеживать оценки, новости школы, достижения и общаться с
        преподавателями и родителями в одном месте.
      </p>
      <div className="flex gap-4 mt-4">
        <AnimatedButton href="/login" variant="primary">
          Войти
        </AnimatedButton>
        <AnimatedButton href="/register" variant="secondary">
          Регистрация
        </AnimatedButton>
      </div>
    </motion.div>
  );
}


function HeroIllustration() {
  return (
    <motion.div {...fadeInRight} className="mt-10 lg:mt-0">
      <img
       src="/images/school-illustration.jpg"
        alt="School illustration showing students and teachers"
        width={512}
        height={512}
        className="w-full max-w-lg drop-shadow-2xl rounded-xl"
        loading="eager"
        onError={(e) => {
         
          const target = e.target as HTMLImageElement;
          target.style.display = "none";
        }}
      />
    </motion.div>
  );
}


function Footer() {
  const currentYear = useMemo(() => new Date().getFullYear(), []);

  return (
    <motion.footer
      {...fadeIn}
      className="absolute bottom-4 w-full text-center text-white/60 text-sm"
    >
      © {currentYear} Aqbobek Lyceum • Smart School Portal
    </motion.footer>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600 relative overflow-hidden">
      <BackgroundBlobs />

      <section className="relative z-10 max-w-7xl mx-auto px-6 flex flex-col lg:flex-row items-center justify-between min-h-screen">
        <HeroContent />
        <HeroIllustration />
      </section>

      <Footer />
    </main>
  );
}

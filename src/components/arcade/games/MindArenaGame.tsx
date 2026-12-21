"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import gsap from "gsap";
import {
  Brain,
  Film,
  Search,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Zap,
  Scissors,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { arcadeSound } from "@/lib/arcade/sound";
import { savePersonalBest, getPersonalBest } from "@/lib/arcade/storage";
import { ScoreSubmitBar } from "@/components/arcade/LeaderboardSheet";
import { CountdownOverlay } from "@/components/arcade/CountdownOverlay";

export type QuizCategory = "brain-battle" | "pop-culture" | "mystery-logic";

interface QuizQuestion {
  q: string;
  options: [string, string, string, string];
  answer: number;
  note: string;
}

interface ReviewEntry {
  question: QuizQuestion;
  picked: number;
}

const QUESTION_BANK: Record<QuizCategory, QuizQuestion[]> = {
  "brain-battle": [
    { q: "Unsur kimia dengan simbol 'Au' pada tabel periodik adalah...", options: ["Perak", "Emas", "Aluminium", "Argon"], answer: 1, note: "Au berasal dari kata Latin 'Aurum' yang berarti emas." },
    { q: "Planet terbesar di tata surya kita adalah...", options: ["Saturnus", "Uranus", "Jupiter", "Neptunus"], answer: 2, note: "Jupiter memiliki diameter sekitar 11 kali Bumi." },
    { q: "Negara manakah yang memiliki jumlah pulau terbanyak di dunia?", options: ["Indonesia", "Swedia", "Filipina", "Jepang"], answer: 1, note: "Swedia tercatat memiliki lebih dari 267.000 pulau." },
    { q: "Siapakah penemu World Wide Web (WWW) pada tahun 1989?", options: ["Alan Turing", "Tim Berners-Lee", "Vint Cerf", "Dennis Ritchie"], answer: 1, note: "Tim Berners-Lee menciptakannya saat bekerja di CERN." },
    { q: "Berapa jumlah tulang pada tubuh manusia dewasa?", options: ["196", "206", "216", "226"], answer: 1, note: "Manusia dewasa memiliki 206 tulang." },
    { q: "Samudra terluas di permukaan Bumi adalah...", options: ["Samudra Atlantik", "Samudra Hindia", "Samudra Pasifik", "Samudra Arktik"], answer: 2, note: "Samudra Pasifik mencakup hampir sepertiga luas Bumi." },
    { q: "Bahasa pemrograman apa yang menjadi dasar mesin JavaScript di browser modern?", options: ["ECMAScript", "TypeScript", "Python", "WebAssembly"], answer: 0, note: "JavaScript distandarisasi melalui spesifikasi ECMAScript." },
    { q: "Kota manakah yang dijuluki 'Kota Hujan' di Indonesia?", options: ["Bandung", "Malang", "Bogor", "Padang"], answer: 2, note: "Bogor memiliki curah hujan tahunan sangat tinggi." },
    { q: "Alat untuk mengukur tekanan udara disebut...", options: ["Anemometer", "Higrometer", "Barometer", "Termometer"], answer: 2, note: "Barometer mengukur tekanan atmosfer." },
    { q: "Mata uang resmi negara Korea Selatan adalah...", options: ["Yen", "Won", "Yuan", "Baht"], answer: 1, note: "Korea Selatan menggunakan Won (KRW)." },
    { q: "Bagian sel yang berfungsi sebagai penghasil energi (powerhouse) adalah...", options: ["Ribosom", "Mitokondria", "Lisosom", "Nukleus"], answer: 1, note: "Mitokondria menghasilkan ATP sebagai sumber energi sel." },
    { q: "Gunung tertinggi di Pulau Jawa adalah...", options: ["Gunung Slamet", "Gunung Merapi", "Gunung Semeru", "Gunung Sumbing"], answer: 2, note: "Puncak Mahameru di Gunung Semeru mencapai 3.676 mdpl." },
  ],
  "pop-culture": [
    { q: "Studio anime yang memproduksi film 'Spirited Away' dan 'My Neighbor Totoro' adalah...", options: ["Kyoto Animation", "MAPPA", "Studio Ghibli", "Ufotable"], answer: 2, note: "Studio Ghibli didirikan oleh Hayao Miyazaki dan Isao Takahata." },
    { q: "Dalam game 'The Legend of Zelda', nama tokoh utama yang dimainkan adalah...", options: ["Zelda", "Link", "Ganon", "Sheik"], answer: 1, note: "Zelda adalah sang putri, sementara tokoh utamanya adalah Link." },
    { q: "Band rock Inggris yang merilis album ikonik 'Abbey Road' adalah...", options: ["Queen", "The Rolling Stones", "The Beatles", "Pink Floyd"], answer: 2, note: "Abbey Road dirilis oleh The Beatles pada 1969." },
    { q: "Siapa sutradara di balik film 'Inception' dan 'Oppenheimer'?", options: ["Denis Villeneuve", "Christopher Nolan", "Ridley Scott", "James Cameron"], answer: 1, note: "Keduanya disutradarai oleh Christopher Nolan." },
    { q: "Buah iblis yang dimakan Monkey D. Luffy di anime One Piece awalnya dikenal sebagai...", options: ["Mera Mera no Mi", "Gomu Gomu no Mi", "Ope Ope no Mi", "Yami Yami no Mi"], answer: 1, note: "Luffy memakan Gomu Gomu no Mi (Hito Hito no Mi, Model: Nika)." },
    { q: "Game battle royale mana yang mempopulerkan lokasi 'Pochinki'?", options: ["Fortnite", "Apex Legends", "PUBG", "Free Fire"], answer: 2, note: "Pochinki adalah lokasi ikonik di map Erangel, PUBG." },
    { q: "Karakter superhero Marvel yang memakai perisai berbahan Vibranium adalah...", options: ["Iron Man", "Captain America", "Thor", "Black Widow"], answer: 1, note: "Perisai Captain America dibuat dari logam fiktif Vibranium." },
    { q: "Grup K-Pop yang mempopulerkan lagu 'Dynamite' dan 'Butter' adalah...", options: ["EXO", "SEVENTEEN", "BTS", "NCT"], answer: 2, note: "Dynamite dirilis oleh BTS pada tahun 2020." },
    { q: "Di film 'Spider-Man: Into the Spider-Verse', tokoh utama Spider-Man baru adalah...", options: ["Ben Reilly", "Miles Morales", "Miguel O'Hara", "Peter B. Parker"], answer: 1, note: "Miles Morales adalah protagonis utama film tersebut." },
    { q: "Konsol game terlaris sepanjang masa hingga kini adalah...", options: ["Nintendo Wii", "PlayStation 2", "Xbox 360", "PlayStation 4"], answer: 1, note: "PlayStation 2 terjual lebih dari 155 juta unit." },
    { q: "Dalam serial 'Attack on Titan', pasukan khusus pembasmi Titan disebut...", options: ["Garrison", "Military Police", "Survey Corps", "Marley Squad"], answer: 2, note: "Survey Corps (Pasukan Pengintai) bertugas di luar tembok." },
    { q: "Film Indonesia 'Jumbo' (2025) merupakan film bergenre...", options: ["Horor", "Animasi Keluarga", "Dokumenter", "Laga"], answer: 1, note: "Jumbo adalah film animasi layar lebar karya kreator Indonesia." },
  ],
  "mystery-logic": [
    { q: "Saya selalu datang, tapi tidak pernah tiba hari ini. Apakah saya?", options: ["Masa lalu", "Besok", "Angin", "Bayangan"], answer: 1, note: "Ketika 'besok' tiba, ia langsung berubah menjadi 'hari ini'." },
    { q: "Jika 3 kucing menangkap 3 tikus dalam 3 menit, berapa menit yang dibutuhkan 100 kucing untuk menangkap 100 tikus?", options: ["100 menit", "30 menit", "3 menit", "1 menit"], answer: 2, note: "Tiap 1 kucing menangkap 1 tikus dalam 3 menit secara bersamaan." },
    { q: "Apa yang makin banyak kamu ambil, makin besar ukurannya?", options: ["Uang", "Lubang", "Beban", "Waktu"], answer: 1, note: "Semakin banyak tanah yang diambil, semakin besar lubangnya." },
    { q: "Sebuah kereta listrik melaju ke utara 80 km/jam, angin bertiup ke barat. Ke mana arah asapnya?", options: ["Selatan", "Barat Daya", "Timur", "Tidak ada asap"], answer: 3, note: "Kereta listrik tidak mengeluarkan asap." },
    { q: "Lanjutkan deret angka ini: 2, 6, 12, 20, 30, ...", options: ["38", "40", "42", "44"], answer: 2, note: "Selisihnya bertambah +4, +6, +8, +10, lalu +12 (30 + 12 = 42)." },
    { q: "Seorang ayah berumur 36 tahun dan anaknya 6 tahun. Berapa tahun lagi umur ayah 3 kali umur anaknya?", options: ["6 tahun", "9 tahun", "12 tahun", "15 tahun"], answer: 1, note: "Dalam 9 tahun: ayah 45 tahun, anak 15 tahun (45 = 3 × 15)." },
    { q: "Apa yang punya kota tanpa rumah, hutan tanpa pohon, dan sungai tanpa air?", options: ["Mimpi", "Peta", "Lukisan", "Buku"], answer: 1, note: "Di atas peta ada simbol kota, hutan, dan sungai tanpa bentuk fisiknya." },
    { q: "Jika kamu menyalip orang di posisi ke-2 dalam lomba lari, sekarang kamu di posisi ke berapa?", options: ["Ke-1", "Ke-2", "Ke-3", "Ke-4"], answer: 1, note: "Kamu mengambil alih posisi ke-2 yang baru saja kamu salip." },
    { q: "Bulan mana dalam setahun yang memiliki 28 hari?", options: ["Hanya Februari", "Februari & April", "Semua 12 bulan", "Desember"], answer: 2, note: "Semua bulan pasti memiliki minimal 28 hari." },
    { q: "Aku punya leher tapi tidak punya kepala, punya dua lengan tapi tidak punya tangan. Apakah aku?", options: ["Botol", "Baju Kemeja", "Gitar", "Kursi"], answer: 1, note: "Baju punya kerah leher dan dua lengan baju." },
    { q: "Di sebuah ruangan gelap hanya ada lilin, lampu minyak, dan tungku kayu. Kamu hanya punya 1 korek api. Mana yang dinyalakan dulu?", options: ["Lilin", "Lampu minyak", "Tungku kayu", "Korek api"], answer: 3, note: "Kamu harus menyalakan korek apinya terlebih dahulu." },
    { q: "Berapa kali angka 9 muncul saat menulis angka dari 1 sampai 100?", options: ["10 kali", "11 kali", "19 kali", "20 kali"], answer: 3, note: "9,19,29,39,49,59,69,79,89,90..99 (99 punya dua angka 9) = 20 kali." },
  ],
};

const CATEGORIES: {
  id: QuizCategory;
  title: string;
  subtitle: string;
  icon: typeof Brain;
}[] = [
  { id: "brain-battle", title: "Brain Battle", subtitle: "Pengetahuan umum & wawasan", icon: Brain },
  { id: "pop-culture", title: "Pop Culture Mania", subtitle: "Film, anime, musik & gaming", icon: Film },
  { id: "mystery-logic", title: "Mystery & Logic", subtitle: "Teka-teki, deret & logika", icon: Search },
];

const TOTAL_Q = 10;
const TIME_PER_Q = 15;

export default function MindArenaGame({
  onScoreSaved,
  onModeChange,
}: {
  onScoreSaved?: () => void;
  onModeChange?: (mode: string) => void;
}) {
  const [category, setCategory] = useState<QuizCategory | null>(null);
  const [countingDown, setCountingDown] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TIME_PER_Q);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);

  // Tactical Lifelines (1x each per round)
  const [used5050, setUsed5050] = useState(false);
  const [usedFreeze, setUsedFreeze] = useState(false);
  const [usedDouble, setUsedDouble] = useState(false);
  const [eliminatedOpts, setEliminatedOpts] = useState<number[]>([]);
  const [doubleActive, setDoubleActive] = useState(false);

  const [reviewLog, setReviewLog] = useState<ReviewEntry[]>([]);
  const [showReview, setShowReview] = useState(false);

  const cardRef = useRef<HTMLDivElement | null>(null);

  const startCategory = useCallback(
    (cat: QuizCategory) => {
      arcadeSound.click();
      const shuffled = [...QUESTION_BANK[cat]].sort(() => Math.random() - 0.5).slice(0, TOTAL_Q);
      setCategory(cat);
      setQuestions(shuffled);
      setIdx(0);
      setTimeLeft(TIME_PER_Q);
      setSelectedOpt(null);
      setScore(0);
      setStreak(0);
      setCorrectCount(0);
      setFinished(false);
      setIsNewBest(false);
      setUsed5050(false);
      setUsedFreeze(false);
      setUsedDouble(false);
      setEliminatedOpts([]);
      setDoubleActive(false);
      setReviewLog([]);
      setShowReview(false);
      setCountingDown(true);
      onModeChange?.(cat);
    },
    [onModeChange]
  );

  useEffect(() => {
    if (!category || countingDown || finished || !cardRef.current) return;
    gsap.fromTo(
      cardRef.current,
      { y: 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: "power2.out" }
    );
  }, [idx, category, countingDown, finished]);

  const advanceQuestion = useCallback(
    (finalScore: number, finalCorrect: number) => {
      if (idx + 1 >= questions.length) {
        setFinished(true);
        if (category) {
          const best = savePersonalBest("mind-arena", category, finalScore);
          setIsNewBest(best);
          onScoreSaved?.();
        }
        if (finalCorrect >= 6) arcadeSound.win();
        else arcadeSound.gameOver();
      } else {
        setIdx((i) => i + 1);
        setTimeLeft(TIME_PER_Q);
        setSelectedOpt(null);
        setEliminatedOpts([]);
        setDoubleActive(false);
      }
    },
    [idx, questions.length, category, onScoreSaved]
  );

  useEffect(() => {
    if (!category || countingDown || finished || selectedOpt !== null) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timer);
          arcadeSound.miss();
          setSelectedOpt(-1);
          setStreak(0);
          setReviewLog((prev) => [...prev, { question: questions[idx], picked: -1 }]);
          setTimeout(() => advanceQuestion(score, correctCount), 1000);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [category, countingDown, finished, selectedOpt, score, correctCount, advanceQuestion, questions, idx]);

  const handleAnswer = (optIdx: number) => {
    if (selectedOpt !== null || finished || eliminatedOpts.includes(optIdx)) return;
    setSelectedOpt(optIdx);

    const current = questions[idx];
    const isCorrect = optIdx === current.answer;
    setReviewLog((prev) => [...prev, { question: current, picked: optIdx }]);

    let nextScore = score;
    let nextCorrect = correctCount;

    if (isCorrect) {
      const nextStreak = streak + 1;
      const base = 150 + timeLeft * 15 + Math.min(nextStreak, 5) * 30;
      const gained = doubleActive ? base * 2 : base;
      nextScore += gained;
      nextCorrect += 1;
      setScore(nextScore);
      setStreak(nextStreak);
      setCorrectCount(nextCorrect);
      if (nextStreak >= 3) arcadeSound.combo(nextStreak);
      else arcadeSound.score();
    } else {
      setStreak(0);
      arcadeSound.miss();
      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          { x: -6 },
          { x: 0, duration: 0.35, ease: "elastic.out(1, 0.3)" }
        );
      }
    }

    setTimeout(() => advanceQuestion(nextScore, nextCorrect), 1000);
  };

  const trigger5050 = () => {
    if (used5050 || selectedOpt !== null) return;
    arcadeSound.lifeline();
    setUsed5050(true);
    const ans = questions[idx].answer;
    const wrong = [0, 1, 2, 3].filter((i) => i !== ans).sort(() => Math.random() - 0.5);
    setEliminatedOpts(wrong.slice(0, 2));
  };

  const triggerFreeze = () => {
    if (usedFreeze || selectedOpt !== null) return;
    arcadeSound.lifeline();
    setUsedFreeze(true);
    setTimeLeft((t) => Math.min(25, t + 8));
  };

  const triggerDouble = () => {
    if (usedDouble || selectedOpt !== null) return;
    arcadeSound.lifeline();
    setUsedDouble(true);
    setDoubleActive(true);
  };

  if (!category) {
    return (
      <div className="flex-1 w-full max-w-xl mx-auto px-4 py-6 flex flex-col justify-center space-y-5">
        <div className="space-y-1">
          <h2
            className="text-2xl font-bold text-[#f4f4f5]"
            style={{ fontFamily: "var(--font-arcade-display)" }}
          >
            Choose Arena
          </h2>
          <p className="text-sm text-[#a1a1aa]">
            10 rapid questions | 3 tactical lifelines (50:50, +8s, 2× Boost) | streak multipliers.
          </p>
        </div>

        <div className="space-y-3">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const best = getPersonalBest("mind-arena", cat.id)?.score ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => startCategory(cat.id)}
                className="w-full text-left p-4 rounded-xl bg-[#111113] hover:bg-[#18181b] border border-[#27272a] hover:border-[#e5a93c] transition-colors flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <Icon size={20} className="text-[#e5a93c] shrink-0" />
                  <div className="min-w-0">
                    <p
                      className="text-base font-semibold text-[#f4f4f5]"
                      style={{ fontFamily: "var(--font-arcade-display)" }}
                    >
                      {cat.title}
                    </p>
                    <p className="text-xs sm:text-sm text-[#a1a1aa] truncate">
                      {cat.subtitle}
                    </p>
                  </div>
                </div>
                <span
                  className="text-xs tabular-nums text-[#e5a93c] shrink-0"
                  style={{ fontFamily: "var(--font-arcade-mono)" }}
                >
                  {best > 0 ? `${best.toLocaleString()} pts` : "Play →"}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (finished) {
    const accuracy = Math.round((correctCount / questions.length) * 100);
    return (
      <div className="flex-1 w-full max-w-md mx-auto px-4 py-6 flex flex-col justify-center">
        <div className="bg-[#111113] border border-[#27272a] rounded-xl p-5 text-center space-y-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#a1a1aa]">
              {CATEGORIES.find((c) => c.id === category)?.title}
            </p>
            <p
              className="text-3xl font-bold tabular-nums text-[#f4f4f5] mt-1"
              style={{ fontFamily: "var(--font-arcade-mono)" }}
            >
              {score.toLocaleString()} pts
            </p>
            {isNewBest && (
              <p className="text-xs font-medium text-[#e5a93c] mt-1">New Personal Best</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs bg-[#09090b] border border-[#27272a] rounded-xl p-3">
            <div>
              <span className="text-[#a1a1aa] block">Correct</span>
              <span
                className="text-[#f4f4f5] font-semibold tabular-nums"
                style={{ fontFamily: "var(--font-arcade-mono)" }}
              >
                {correctCount}/{questions.length}
              </span>
            </div>
            <div>
              <span className="text-[#a1a1aa] block">Accuracy</span>
              <span
                className="text-[#e5a93c] font-semibold tabular-nums"
                style={{ fontFamily: "var(--font-arcade-mono)" }}
              >
                {accuracy}%
              </span>
            </div>
          </div>

          <ScoreSubmitBar
            gameSlug="mind-arena"
            mode={category}
            score={score}
            meta={{ accuracy, correct: correctCount, total: questions.length }}
          />

          <button
            type="button"
            onClick={() => setShowReview((r) => !r)}
            className="w-full h-10 rounded-lg bg-[#09090b] border border-[#27272a] text-xs font-medium text-[#a1a1aa] hover:text-[#f4f4f5] inline-flex items-center justify-center gap-1.5"
          >
            <span>{showReview ? "Hide Answer Review" : "Review Answers"}</span>
            {showReview ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {showReview && (
            <div className="max-h-48 overflow-y-auto text-left divide-y divide-[#27272a] border border-[#27272a] rounded-xl bg-[#09090b] px-3">
              {reviewLog.map((item, i) => {
                const ok = item.picked === item.question.answer;
                return (
                  <div key={i} className="py-2.5 space-y-1 text-xs">
                    <p className="text-[#f4f4f5] font-medium">
                      {i + 1}. {item.question.q}
                    </p>
                    <p className={ok ? "text-emerald-400" : "text-red-400"}>
                      {ok
                        ? `Correct: ${item.question.options[item.question.answer]}`
                        : `Answer: ${item.question.options[item.question.answer]}`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setCategory(null)}
              className="h-12 rounded-xl bg-[#18181b] border border-[#27272a] text-sm font-medium text-[#f4f4f5]"
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => startCategory(category)}
              className="h-12 rounded-xl bg-[#f4f4f5] text-[#09090b] font-semibold text-sm inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw size={15} />
              <span>Play Again</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const current = questions[idx];
  const progressPct = Math.min(100, (timeLeft / TIME_PER_Q) * 100);

  return (
    <div className="relative flex-1 w-full max-w-xl mx-auto px-4 py-3 flex flex-col justify-between gap-3">
      <CountdownOverlay
        active={countingDown}
        label={CATEGORIES.find((c) => c.id === category)?.title}
        onComplete={() => setCountingDown(false)}
      />

      {/* Header Metrics + Timer Bar */}
      <div className="space-y-2">
        <div
          className="flex items-center justify-between text-xs text-[#a1a1aa]"
          style={{ fontFamily: "var(--font-arcade-mono)" }}
        >
          <span>
            Q {idx + 1}/{questions.length}
          </span>
          <span className="text-[#e5a93c]">
            Streak {streak}x {doubleActive ? "| 2× ON" : ""}
          </span>
          <span className="text-[#f4f4f5] font-semibold tabular-nums">
            {score.toLocaleString()} pts
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#18181b] overflow-hidden">
          <div
            className="h-full bg-[#e5a93c] transition-all duration-700 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Card & Options */}
      <div ref={cardRef} className="flex-1 flex flex-col justify-center space-y-3">
        <div className="bg-[#111113] border border-[#27272a] rounded-xl p-4 space-y-2">
          <p
            className="text-base sm:text-xl font-semibold text-[#f4f4f5] leading-snug"
            style={{ fontFamily: "var(--font-arcade-display)" }}
          >
            {current.q}
          </p>
          {selectedOpt !== null && (
            <p className="text-xs text-[#a1a1aa] pt-1 border-t border-[#27272a]">
              {current.note}
            </p>
          )}
        </div>

        <div className="space-y-2">
          {current.options.map((opt, oIdx) => {
            const isEliminated = eliminatedOpts.includes(oIdx);
            const isPicked = selectedOpt === oIdx;
            const isRight = oIdx === current.answer;
            let btnClass =
              "bg-[#111113] border-[#27272a] text-[#f4f4f5] hover:border-[#52525b]";

            if (isEliminated) {
              btnClass = "bg-[#09090b] border-[#18181b] text-[#3f3f46] opacity-40";
            } else if (selectedOpt !== null) {
              if (isRight) {
                btnClass = "bg-emerald-950/60 border-emerald-500 text-emerald-100";
              } else if (isPicked) {
                btnClass = "bg-red-950/60 border-red-500 text-red-100";
              } else {
                btnClass = "bg-[#111113] border-[#27272a] text-[#71717a]";
              }
            }

            return (
              <button
                key={oIdx}
                type="button"
                disabled={selectedOpt !== null || isEliminated}
                onClick={() => handleAnswer(oIdx)}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl border text-left text-sm sm:text-base font-medium flex items-center justify-between gap-3 transition-colors ${btnClass}`}
              >
                <span>{opt}</span>
                {selectedOpt !== null && isRight && (
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                )}
                {selectedOpt !== null && isPicked && !isRight && (
                  <XCircle size={18} className="text-red-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tactical Lifelines Bar */}
      <div className="shrink-0 grid grid-cols-3 gap-2 pb-1">
        <button
          type="button"
          disabled={used5050 || selectedOpt !== null}
          onClick={trigger5050}
          className="h-10 rounded-lg bg-[#111113] border border-[#27272a] disabled:opacity-35 text-xs font-medium text-[#f4f4f5] inline-flex items-center justify-center gap-1.5"
        >
          <Scissors size={14} className="text-[#e5a93c]" />
          <span>50:50</span>
        </button>
        <button
          type="button"
          disabled={usedFreeze || selectedOpt !== null}
          onClick={triggerFreeze}
          className="h-10 rounded-lg bg-[#111113] border border-[#27272a] disabled:opacity-35 text-xs font-medium text-[#f4f4f5] inline-flex items-center justify-center gap-1.5"
        >
          <Clock size={14} className="text-[#e5a93c]" />
          <span>+8s</span>
        </button>
        <button
          type="button"
          disabled={usedDouble || selectedOpt !== null}
          onClick={triggerDouble}
          className="h-10 rounded-lg bg-[#111113] border border-[#27272a] disabled:opacity-35 text-xs font-medium text-[#f4f4f5] inline-flex items-center justify-center gap-1.5"
        >
          <Zap size={14} className="text-[#e5a93c]" />
          <span>2× Boost</span>
        </button>
      </div>
    </div>
  );
}

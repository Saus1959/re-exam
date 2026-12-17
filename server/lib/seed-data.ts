import type { Difficulty, ExamInput } from "../types/index.ts";

/** Demo users. */
export const STUDENTS: string[] = ["Aysel Demo", "Murad Demo", "Leyla Demo"];

export const STUDENT_EMAIL_DOMAIN = "example.com";

/** "Əlirza Əyyubzadə Fuad" -> "elirza.eyyubzade@example.com" */
export function toEmail(fullName: string): string {
  const ascii = (s: string) =>
    s
      .replace(/ə/g, "e")
      .replace(/Ə/g, "e")
      .replace(/ı/g, "i")
      .replace(/İ/g, "i")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const [first, last] = fullName.split(/\s+/);
  return `${ascii(first)}.${ascii(last)}@${STUDENT_EMAIL_DOMAIN}`;
}

export const SAMPLE_EXAM: Omit<ExamInput, "category"> = {
  title: { en: "General Knowledge", az: "Ümumi biliklər" },
  description: {
    en: "A short warm-up exam with six questions on geography, science and maths.",
    az: "Coğrafiya, elm və riyaziyyat üzrə altı sualdan ibarət qısa isinmə imtahanı.",
  },
  difficulty: "easy",
  durationMinutes: 15,
  passingScore: 60,
  published: true,
  questions: [
    {
      text: { en: "What is the capital of Azerbaijan?", az: "Azərbaycanın paytaxtı hansı şəhərdir?" },
      options: [
        { en: "Baku", az: "Bakı" },
        { en: "Ganja", az: "Gəncə" },
        { en: "Sumqayit", az: "Sumqayıt" },
        { en: "Shaki", az: "Şəki" },
      ],
      correctIndex: 0,
    },
    {
      text: { en: "What is 7 × 8?", az: "7 × 8 neçə edir?" },
      options: [
        { en: "54", az: "54" },
        { en: "56", az: "56" },
        { en: "58", az: "58" },
        { en: "64", az: "64" },
      ],
      correctIndex: 1,
    },
    {
      text: {
        en: "Which is the largest planet in the Solar System?",
        az: "Günəş sistemində ən böyük planet hansıdır?",
      },
      options: [
        { en: "Earth", az: "Yer" },
        { en: "Mars", az: "Mars" },
        { en: "Jupiter", az: "Yupiter" },
        { en: "Venus", az: "Venera" },
      ],
      correctIndex: 2,
    },
    {
      text: { en: "What is the chemical formula of water?", az: "Suyun kimyəvi formulu hansıdır?" },
      options: [
        { en: "O2", az: "O2" },
        { en: "H2O", az: "H2O" },
        { en: "CO2", az: "CO2" },
        { en: "NaCl", az: "NaCl" },
      ],
      correctIndex: 1,
    },
    {
      text: {
        en: "Which sea does Azerbaijan have a coast on?",
        az: "Azərbaycan hansı dənizin sahilində yerləşir?",
      },
      options: [
        { en: "Black Sea", az: "Qara dəniz" },
        { en: "Caspian Sea", az: "Xəzər dənizi" },
        { en: "Mediterranean Sea", az: "Aralıq dənizi" },
        { en: "Baltic Sea", az: "Baltik dənizi" },
      ],
      correctIndex: 1,
    },
    {
      text: { en: "How many continents are there on Earth?", az: "Yer kürəsində neçə qitə var?" },
      options: [
        { en: "5", az: "5" },
        { en: "6", az: "6" },
        { en: "7", az: "7" },
        { en: "8", az: "8" },
      ],
      correctIndex: 2,
    },
  ],
};

export const CATEGORIES = [
  { slug: "general", name: { en: "General", az: "Ümumi" }, order: 1 },
  { slug: "programming", name: { en: "Programming", az: "Proqramlaşdırma" }, order: 2 },
  { slug: "math", name: { en: "Mathematics", az: "Riyaziyyat" }, order: 3 },
];

const q = (en: string, az: string, options: string[], correctIndex: number) => ({
  text: { en, az },
  options: options.map((o) => ({ en: o, az: o })),
  correctIndex,
});
const exam = (category: string, difficulty: Difficulty, en: string, az: string, questions: ReturnType<typeof q>[]) => ({
  category,
  data: { title: { en, az }, description: { en, az }, difficulty, durationMinutes: 10, passingScore: 60, published: true, questions },
});

export const EXAMS = [
  { category: "general", data: SAMPLE_EXAM },
  exam("programming", "medium", "JavaScript basics", "JavaScript əsasları", [
    q("What does typeof null return?", "typeof null nə qaytarır?", ["null", "object", "undefined"], 1),
    q("Which method adds an item to the end of an array?", "Massivin sonuna element əlavə edən metod hansıdır?", ["push", "shift", "pop"], 0),
  ]),
  exam("math", "hard", "Numbers and logic", "Ədədlər və məntiq", [
    q("What is 2 to the power of 10?", "2 üstü 10 neçədir?", ["512", "1000", "1024"], 2),
    q("Which number is prime?", "Hansı ədəd sadədir?", ["91", "97", "87"], 1),
  ]),
];

/**
 * Fills the database with the first admin, the students and a sample exam.
 * Safe to run many times: existing records are skipped.
 *
 *   npm run seed
 */
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { CATEGORIES, EXAMS, STUDENTS, toEmail } from "./lib/seed-data.ts";
import { calcPoints } from "./lib/points.ts";
import { Attempt } from "./models/Attempt.ts";
import { Category } from "./models/Category.ts";
import { Exam } from "./models/Exam.ts";
import { User } from "./models/User.ts";

try {
  process.loadEnvFile();
} catch {}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not defined (.env.local)");

  const studentPassword = process.env.SEED_STUDENT_PASSWORD || "Exam2026!";
  await mongoose.connect(uri);

  // remove reversible password copies left by older versions
  await User.collection.updateMany({}, { $unset: { passwordEnc: "" } });

  // --- admin ---
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    if (!(await User.exists({ email: adminEmail }))) {
      await User.create({
        name: "Administrator",
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, 10),
        role: "admin",
      });
      console.log(`+ admin   ${adminEmail}`);
    } else {
      console.log(`= admin   ${adminEmail} (already exists)`);
    }
  } else {
    console.log("! ADMIN_EMAIL / ADMIN_PASSWORD not set: admin was not created");
  }

  // --- students ---
  const passwordHash = await bcrypt.hash(studentPassword, 10);
  for (const name of STUDENTS) {
    const email = toEmail(name);
    if (await User.exists({ email })) continue;
    await User.create({ name, email, passwordHash, role: "user" });
    console.log(`+ student ${email}  (${name})`);
  }

  // --- categories and exams ---
  const ids = new Map<string, string>();
  for (const c of CATEGORIES) {
    const doc = (await Category.findOne({ slug: c.slug })) ?? (await Category.create(c));
    ids.set(c.slug, String(doc._id));
  }
  // exams created before categories existed
  await Exam.collection.updateMany({ category: { $exists: false } }, { $set: { category: new mongoose.Types.ObjectId(ids.get("general")), difficulty: "medium" } });

  const demo = await User.find({ email: { $in: STUDENTS.map(toEmail) } });
  for (const { category, data } of EXAMS) {
    const exam = (await Exam.findOne({ "title.en": data.title.en })) ?? (await Exam.create({ ...data, category: ids.get(category) }));
    for (const [n, user] of demo.entries()) {
      if (await Attempt.exists({ user: user._id, exam: exam._id })) continue;
      const total = exam.questions.length;
      const score = Math.max(0, total - n);
      const percent = Math.round((score / total) * 100);
      const now = new Date();
      await Attempt.create({
        user: user._id, exam: exam._id, examTitle: data.title,
        answers: exam.questions.map((q, i) => (i < score ? q.correctIndex : -1)),
        score, total, percent, passed: percent >= exam.passingScore, status: "finished",
        startedAt: now, expiresAt: now, finishedAt: now,
        durationSec: 60 + n * 30, isRanked: true, points: calcPoints(score, total, exam.difficulty),
      });
    }
  }

  console.log(`\nStudent password: ${studentPassword}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});

/**
 * One-time idempotent migration for forum fields on existing exams.
 *
 *   --dry-run   show how many documents would be updated without writing
 */
import mongoose from "mongoose";
import { Exam } from "./models/Exam.ts";

try {
  process.loadEnvFile(".env.local");
} catch {}
try {
  process.loadEnvFile();
} catch {}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not defined (.env / .env.local)");

  const isDryRun = process.argv.includes("--dry-run");
  await mongoose.connect(uri);

  const needsSource = {
    $or: [{ source: { $exists: false } }, { source: null }],
  };
  const missingStatus = {
    $or: [{ status: { $exists: false } }, { status: null }],
  };
  const needsStatusPublished = {
    $and: [missingStatus, { published: true }],
  };
  const needsStatusDraft = {
    $and: [missingStatus, { published: { $ne: true } }],
  };
  const needsAuthor = { author: { $exists: false } };
  const needsPublishedAt = { publishedAt: { $exists: false } };
  const needsArchivedAt = { archivedAt: { $exists: false } };

  const [
    totalExams,
    sourceCount,
    statusPubCount,
    statusDraftCount,
    authorCount,
    publishedAtCount,
    archivedAtCount,
  ] = await Promise.all([
    Exam.collection.countDocuments({}),
    Exam.collection.countDocuments(needsSource),
    Exam.collection.countDocuments(needsStatusPublished),
    Exam.collection.countDocuments(needsStatusDraft),
    Exam.collection.countDocuments(needsAuthor),
    Exam.collection.countDocuments(needsPublishedAt),
    Exam.collection.countDocuments(needsArchivedAt),
  ]);

  console.log(`Exams total: ${totalExams}`);
  console.log(`  missing source           : ${sourceCount}`);
  console.log(`  missing status (pub)     : ${statusPubCount}`);
  console.log(`  missing status (draft)   : ${statusDraftCount}`);
  console.log(`  missing author           : ${authorCount}`);
  console.log(`  missing publishedAt      : ${publishedAtCount}`);
  console.log(`  missing archivedAt       : ${archivedAtCount}`);

  if (isDryRun) {
    console.log("\nDry run finished. No documents were modified.");
    return;
  }

  const now = new Date();
  const resSource = await Exam.collection.updateMany(needsSource, {
    $set: { source: "official" },
  });
  const resStatusPub = await Exam.collection.updateMany(needsStatusPublished, {
    $set: { status: "published" },
  });
  const resStatusDraft = await Exam.collection.updateMany(needsStatusDraft, {
    $set: { status: "draft" },
  });
  const resAuthor = await Exam.collection.updateMany(needsAuthor, {
    $set: { author: null },
  });
  const resPublishedAtPub = await Exam.collection.updateMany(
    { publishedAt: { $exists: false }, status: "published" },
    { $set: { publishedAt: now } },
  );
  const resPublishedAtOther = await Exam.collection.updateMany(
    { publishedAt: { $exists: false }, status: { $ne: "published" } },
    { $set: { publishedAt: null } },
  );
  const resArchivedAt = await Exam.collection.updateMany(needsArchivedAt, {
    $set: { archivedAt: null },
  });

  console.log("\nMigration applied:");
  console.log(`  source -> "official"     : ${resSource.modifiedCount}`);
  console.log(`  status -> "published"    : ${resStatusPub.modifiedCount}`);
  console.log(`  status -> "draft"        : ${resStatusDraft.modifiedCount}`);
  console.log(`  author -> null           : ${resAuthor.modifiedCount}`);
  console.log(
    `  publishedAt -> now       : ${resPublishedAtPub.modifiedCount}`,
  );
  console.log(
    `  publishedAt -> null      : ${resPublishedAtOther.modifiedCount}`,
  );
  console.log(`  archivedAt -> null       : ${resArchivedAt.modifiedCount}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

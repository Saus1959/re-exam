import mongoose, { Schema, type Model, type Types } from "mongoose";
import { LocalizedSchema } from "./shared.ts";
import type { ExamInput } from "../types/index.ts";

export const EXAM_SOURCES = ["official", "community"] as const;
export type ExamSource = (typeof EXAM_SOURCES)[number];

export const EXAM_STATUSES = ["draft", "published", "archived"] as const;
export type ExamStatus = (typeof EXAM_STATUSES)[number];

export interface IExam extends Omit<ExamInput, "category"> {
  category: Types.ObjectId;
  author?: Types.ObjectId;
  source: ExamSource;
  status: ExamStatus;
  publishedAt?: Date;
  archivedAt?: Date;
  archivedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const QuestionSchema = new Schema(
  {
    text: { type: LocalizedSchema, required: true },
    options: { type: [LocalizedSchema], default: [] },
    correctIndex: { type: Number, required: true },
    explanation: { type: LocalizedSchema, default: () => ({ en: "", az: "" }) },
  },
  { _id: false },
);

const ExamSchema = new Schema<IExam>(
  {
    title: { type: LocalizedSchema, required: true },
    description: { type: LocalizedSchema, default: () => ({ en: "", az: "" }) },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
      required: true,
    },
    durationMinutes: { type: Number, required: true, min: 1 },
    passingScore: { type: Number, required: true, min: 0, max: 100 },
    published: { type: Boolean, default: false },
    author: { type: Schema.Types.ObjectId, ref: "User", index: true },
    source: {
      type: String,
      enum: EXAM_SOURCES,
      default: "official",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: EXAM_STATUSES,
      default: "draft",
      required: true,
      index: true,
    },
    publishedAt: { type: Date },
    archivedAt: { type: Date },
    archivedBy: { type: Schema.Types.ObjectId, ref: "User" },
    questions: { type: [QuestionSchema], default: [] },
  },
  { timestamps: true },
);

ExamSchema.index({ status: 1, source: 1, createdAt: -1 });
ExamSchema.index({ author: 1, status: 1, createdAt: -1 });

export const Exam: Model<IExam> =
  (mongoose.models.Exam as Model<IExam>) ||
  mongoose.model<IExam>("Exam", ExamSchema);

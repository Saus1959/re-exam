import mongoose, { Schema, type Model, type Types } from "mongoose";
import { LocalizedSchema } from "./shared.ts";
import type { ExamInput } from "../types/index.ts";

export interface IExam extends Omit<ExamInput, "category"> {
  category: Types.ObjectId;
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
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium", required: true },
    durationMinutes: { type: Number, required: true, min: 1 },
    passingScore: { type: Number, required: true, min: 0, max: 100 },
    published: { type: Boolean, default: false },
    questions: { type: [QuestionSchema], default: [] },
  },
  { timestamps: true },
);

export const Exam: Model<IExam> =
  (mongoose.models.Exam as Model<IExam>) || mongoose.model<IExam>("Exam", ExamSchema);

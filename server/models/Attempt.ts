import mongoose, { Schema, type Model, type Types } from "mongoose";
import { LocalizedSchema } from "./shared.ts";
import type { AttemptStatus, Localized } from "../types/index.ts";

export interface IAttempt {
  user: Types.ObjectId;
  exam: Types.ObjectId;
  examTitle: Localized;
  answers: number[];
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  status: AttemptStatus;
  startedAt: Date;
  expiresAt: Date;
  finishedAt?: Date;
  durationSec: number;
  points: number;
  isRanked: boolean;
}

const AttemptSchema = new Schema<IAttempt>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  exam: { type: Schema.Types.ObjectId, ref: "Exam", required: true, index: true },
  examTitle: { type: LocalizedSchema, required: true },
  answers: { type: [Number], default: [] },
  score: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  percent: { type: Number, default: 0 },
  passed: { type: Boolean, default: false },
  status: { type: String, enum: ["in_progress", "finished"], default: "in_progress" },
  startedAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
  finishedAt: { type: Date },
  durationSec: { type: Number, default: 0 },
  points: { type: Number, default: 0 },
  isRanked: { type: Boolean, default: false },
});

// at most one ranked attempt per user and exam, even with concurrent requests
AttemptSchema.index({ user: 1, exam: 1 }, { unique: true, partialFilterExpression: { isRanked: true } });

export const Attempt: Model<IAttempt> =
  (mongoose.models.Attempt as Model<IAttempt>) ||
  mongoose.model<IAttempt>("Attempt", AttemptSchema);

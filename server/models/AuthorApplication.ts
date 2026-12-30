import mongoose, { Schema, type Model, type Types } from "mongoose";

export const APPLICATION_STATUSES = [
  "pending",
  "approved",
  "rejected",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export interface IAuthorApplication {
  user: Types.ObjectId;
  topics: string[];
  bio: string;
  portfolioUrl: string;
  status: ApplicationStatus;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  rejectReason: string;
  createdAt: Date;
  updatedAt: Date;
}

const AuthorApplicationSchema = new Schema<IAuthorApplication>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    topics: {
      type: [String],
      default: [],
    },
    bio: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    portfolioUrl: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: "pending",
      required: true,
      index: true,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: {
      type: Date,
    },
    rejectReason: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true },
);

AuthorApplicationSchema.index(
  { user: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } },
);
AuthorApplicationSchema.index({ status: 1, createdAt: -1 });
AuthorApplicationSchema.index({ user: 1, createdAt: -1 });

export const AuthorApplication: Model<IAuthorApplication> =
  (mongoose.models.AuthorApplication as Model<IAuthorApplication>) ||
  mongoose.model<IAuthorApplication>(
    "AuthorApplication",
    AuthorApplicationSchema,
  );

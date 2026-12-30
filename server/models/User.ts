import mongoose, { Schema, type Model } from "mongoose";
import type { Role } from "../types/index.ts";
import { USER_ROLES } from "../lib/roles.ts";

export interface IUser {
  name: string;
  email: string;
  emailVerified: boolean;
  verificationCodeHash?: string;
  verificationCodeExpires?: Date;
  verificationAttempts: number;
  verificationLastSent?: Date;
  passwordHash: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    verificationCodeHash: {
      type: String,
      select: false,
    },
    verificationCodeExpires: {
      type: Date,
    },
    verificationAttempts: {
      type: Number,
      default: 0,
    },
    verificationLastSent: {
      type: Date,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: USER_ROLES, default: "user" },
  },
  { timestamps: true },
);

export const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) ||
  mongoose.model<IUser>("User", UserSchema);

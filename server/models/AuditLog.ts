import mongoose from "mongoose";
import { USER_ROLES } from "../lib/roles.ts";

export const AUDIT_ACTIONS = [
  "APPLICATION_SUBMITTED",
  "APPLICATION_APPROVED",
  "APPLICATION_REJECTED",
  "ROLE_REVOKED",
  "TEST_CREATED",
  "TEST_UPDATED",
  "TEST_PUBLISHED",
  "TEST_ARCHIVED",
  "TEST_RESTORED",
  "TEST_DELETED",
  "COMMENT_DELETED_BY_ADMIN",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_TARGET_TYPES = [
  "application",
  "test",
  "user",
  "comment",
] as const;

export type AuditTargetType = (typeof AUDIT_TARGET_TYPES)[number];

const actorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      required: true,
    },
    name: {
      type: String,
      default: "",
    },
    email: {
      type: String,
      default: "",
    },
  },
  { _id: false },
);

const targetSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: AUDIT_TARGET_TYPES,
      required: true,
    },
    id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    label: {
      type: String,
      default: "",
    },
  },
  { _id: false },
);

const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: actorSchema,
      required: true,
    },
    action: {
      type: String,
      enum: AUDIT_ACTIONS,
      required: true,
    },
    target: {
      type: targetSchema,
      required: true,
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    requestId: {
      type: String,
      default: "",
    },
    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  },
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ "target.type": 1, "target.id": 1, createdAt: -1 });
auditLogSchema.index({ "actor.userId": 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

function blockMutation() {
  throw new Error("AuditLog is append-only");
}

auditLogSchema.pre("updateOne", blockMutation);
auditLogSchema.pre("updateMany", blockMutation);
auditLogSchema.pre("findOneAndUpdate", blockMutation);
auditLogSchema.pre("replaceOne", blockMutation);
auditLogSchema.pre("deleteOne", blockMutation);
auditLogSchema.pre("deleteMany", blockMutation);
auditLogSchema.pre("findOneAndDelete", blockMutation);

export const AuditLog = mongoose.model("AuditLog", auditLogSchema);

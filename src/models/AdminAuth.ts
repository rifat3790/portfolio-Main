import mongoose, { Schema } from 'mongoose';

/** The connected authenticator app. There is one admin, so there is at most one of these. */
export interface IAdminAuth {
  _id: string;
  secret: string; // Encrypted
  lastStep: number; // The 30 seconds of the last accepted code, so no code works twice
  tries: number;
  lockedUntil?: Date;
}

const AdminAuthSchema = new Schema<IAdminAuth>({
  _id: { type: String, required: true },
  secret: { type: String, required: true },
  lastStep: { type: Number, default: 0 },
  tries: { type: Number, default: 0 },
  lockedUntil: { type: Date },
}, { timestamps: true });

export default (mongoose.models.AdminAuth as mongoose.Model<IAdminAuth>) || mongoose.model<IAdminAuth>('AdminAuth', AdminAuthSchema);

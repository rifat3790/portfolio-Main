import mongoose, { Schema, Document } from 'mongoose';

export interface IVisitorLog extends Document {
  ip: string;
  country: string;
  countryCode: string;
  city?: string;
  pageUrl: string;
  userAgent: string;
  device: 'Desktop' | 'Mobile' | 'Tablet';
  browser: 'Chrome' | 'Safari' | 'Firefox' | 'Edge' | 'Other';
  action: string; // 'pageview' | 'click_project' | 'download_cv' | 'open_chat' | 'submit_contact' etc.
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const VisitorLogSchema: Schema = new Schema(
  {
    ip: { type: String, default: '127.0.0.1' },
    country: { type: String, default: 'Unknown' },
    countryCode: { type: String, default: '' },
    city: { type: String, default: '' },
    pageUrl: { type: String, default: '/' },
    userAgent: { type: String, default: '' },
    device: { type: String, enum: ['Desktop', 'Mobile', 'Tablet'], default: 'Desktop' },
    browser: { type: String, enum: ['Chrome', 'Safari', 'Firefox', 'Edge', 'Other'], default: 'Chrome' },
    action: { type: String, required: true, default: 'pageview' },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);
VisitorLogSchema.index({ createdAt: -1 });
VisitorLogSchema.index({ action: 1, createdAt: -1 });

// Delete model cached during dev reload if present
if (process.env.NODE_ENV === 'development' && mongoose.models.VisitorLog) {
  delete (mongoose.models as Record<string, unknown>).VisitorLog;
}

export default mongoose.models.VisitorLog || mongoose.model<IVisitorLog>('VisitorLog', VisitorLogSchema);

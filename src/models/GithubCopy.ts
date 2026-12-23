import mongoose, { Schema } from 'mongoose';

/** The last good answer from GitHub, shown when GitHub does not answer. One document per username. */
const GithubCopySchema = new Schema<{ _id: string; data: unknown }>({ _id: String, data: Schema.Types.Mixed }, { timestamps: true });

export default (mongoose.models.GithubCopy as mongoose.Model<{ _id: string; data: unknown }>) || mongoose.model('GithubCopy', GithubCopySchema);

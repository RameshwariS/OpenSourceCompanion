import mongoose from 'mongoose';

const { Schema } = mongoose;

export const MAX_MESSAGE_LENGTH = 300;
export const NOTIFICATION_TYPES = ['org_issue', 'org_issue_summary', 'pr_merged', 'issue_closed'];

const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    message: { type: String, required: true, maxlength: MAX_MESSAGE_LENGTH },
    // An internal path ("/issues/acme/widgets/7") or a https://github.com/ URL
    link: { type: String, default: '' },
    // Identifies the EVENT (e.g. "org-issue:12345") so a job that runs twice can't notify twice
    dedupeKey: { type: String, required: true },
    // A summary ("3 more issues") stands for several events. Their keys go here, so none is announced again.
    covers: { type: [String], default: undefined },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ user: 1, dedupeKey: 1 }, { unique: true });
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1 });
// MongoDB deletes notifications 90 days after creation. The dedupeKey goes with them, so an event
// that could be found again later than this would be announced twice (see orgIssues.job.js).
export const NOTIFICATION_TTL_DAYS = 90;
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: NOTIFICATION_TTL_DAYS * 24 * 60 * 60 });

export default mongoose.model('Notification', notificationSchema);
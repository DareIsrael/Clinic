import mongoose from 'mongoose';
import {
  normalizeEmail,
  normalizePhone,
  normalizeName,
  buildBlacklistMatchQuery,
} from '../utils/blacklist.js';

const blacklistSchema = new mongoose.Schema({
  // Values as entered by the administrator (for display)
  fullName: {
    type: String,
    trim: true,
    maxlength: [150, 'Full name cannot exceed 150 characters'],
    default: ''
  },
  phone: {
    type: String,
    trim: true,
    maxlength: [40, 'Phone number cannot exceed 40 characters'],
    default: ''
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    maxlength: [254, 'Email cannot exceed 254 characters'],
    default: ''
  },
  // Normalised values used for matching (always derived, never set directly)
  normalizedName: { type: String, default: '' },
  normalizedPhone: { type: String, default: '' },
  normalizedEmail: { type: String, default: '' },

  // Internal note — never shown to customers
  reason: {
    type: String,
    required: [true, 'An internal reason is required'],
    trim: true,
    maxlength: [1000, 'Reason cannot exceed 1000 characters']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Derive normalised fields and require at least one identifier
blacklistSchema.pre('validate', function () {
  this.normalizedName = normalizeName(this.fullName);
  this.normalizedPhone = normalizePhone(this.phone);
  this.normalizedEmail = normalizeEmail(this.email);

  if (this.phone && !this.normalizedPhone) {
    this.invalidate('phone', 'Please enter a valid phone number (at least 7 digits)');
  }
  if (this.email && !this.normalizedEmail) {
    this.invalidate('email', 'Please enter a valid email address');
  }
  if (!this.normalizedName && !this.normalizedPhone && !this.normalizedEmail) {
    this.invalidate('fullName', 'Provide at least a full name, phone number or email address');
  }
});

/**
 * Returns the first active blacklist entry matching the booking details, or null.
 */
blacklistSchema.statics.findActiveMatch = function (details) {
  const query = buildBlacklistMatchQuery(details);
  if (!query) return Promise.resolve(null);
  return this.findOne(query).select('_id').lean();
};

/**
 * Returns another active entry that already uses the same phone or email, or null.
 */
blacklistSchema.statics.findActiveDuplicate = function ({ phone, email }, excludeId = null) {
  const or = [];
  const p = normalizePhone(phone);
  const e = normalizeEmail(email);
  if (p) or.push({ normalizedPhone: p });
  if (e) or.push({ normalizedEmail: e });
  if (or.length === 0) return Promise.resolve(null);

  const query = { isActive: true, $or: or };
  if (excludeId) query._id = { $ne: excludeId };
  return this.findOne(query).select('_id').lean();
};

blacklistSchema.index({ isActive: 1, normalizedEmail: 1 });
blacklistSchema.index({ isActive: 1, normalizedPhone: 1 });
blacklistSchema.index({ isActive: 1, normalizedName: 1 });
blacklistSchema.index({ createdAt: -1 });

export default mongoose.models.Blacklist || mongoose.model('Blacklist', blacklistSchema);

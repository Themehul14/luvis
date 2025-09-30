import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  address: string;
  email?: string;
  provider: 'google' | 'email';
  profileId?: string;
  isActive: boolean;
  lastLogin: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema({
  address: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  email: {
    type: String,
    sparse: true,
    unique: true,
  },
  provider: {
    type: String,
    enum: ['google', 'email'],
    required: true,
  },
  profileId: {
    type: String,
    unique: true,
    sparse: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  lastLogin: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Indexes
UserSchema.index({ address: 1 });
UserSchema.index({ email: 1 });
UserSchema.index({ profileId: 1 });

export default mongoose.model<IUser>('User', UserSchema);

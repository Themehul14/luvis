import mongoose, { Document, Schema } from 'mongoose';

export interface IMatch extends Document {
  user1: string; // Profile ID or Address
  user2: string; // Profile ID or Address
  status: 'pending' | 'matched' | 'expired' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}

const MatchSchema: Schema = new Schema({
  user1: {
    type: String,
    required: true,
    index: true,
  },
  user2: {
    type: String,
    required: true,
    index: true,
  },
  status: {
    type: String,
    enum: ['pending', 'matched', 'expired', 'rejected'],
    default: 'pending',
  },
}, {
  timestamps: true,
});

// Compound indexes
MatchSchema.index({ user1: 1, user2: 1 }, { unique: true });
MatchSchema.index({ user1: 1, status: 1 });
MatchSchema.index({ user2: 1, status: 1 });

export default mongoose.model<IMatch>('Match', MatchSchema);

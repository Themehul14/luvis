import mongoose, { Document, Schema } from 'mongoose';

export interface IMessage extends Document {
  matchId: string;
  sender: string; // User address or profile ID
  recipient: string; // User address or profile ID
  content: string; // Encrypted content
  contentType: 'text' | 'image' | 'file';
  isRead: boolean;
  timestamp: Date;
  encryptedAt: Date;
}

const MessageSchema: Schema = new Schema({
  matchId: {
    type: String,
    required: true,
    index: true,
  },
  sender: {
    type: String,
    required: true,
  },
  recipient: {
    type: String,
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  contentType: {
    type: String,
    enum: ['text', 'image', 'file'],
    default: 'text',
  },
  isRead: {
    type: Boolean,
    default: false,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  encryptedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Indexes
MessageSchema.index({ matchId: 1, timestamp: -1 });
MessageSchema.index({ sender: 1, timestamp: -1 });
MessageSchema.index({ recipient: 1, timestamp: -1 });

export default mongoose.model<IMessage>('Message', MessageSchema);

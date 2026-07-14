import { Schema, model } from 'mongoose';

const VoiceProfileSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    voiceId: {
      type: String,
      required: true,
      unique: true,
    },
    provider: {
      type: String,
      enum: ['elevenlabs', 'fallback', 'local', 'gradium'],
      default: 'fallback',
    },
    isActive: {
      type: Boolean,
      default: false,
    },
    sampleUrls: {
      type: [String],
      default: [],
    },
    refText: {
      type: String,
      default: 'This is a sample recording of my voice.',
    },
  },
  { timestamps: true }
);

export default model('VoiceProfile', VoiceProfileSchema);

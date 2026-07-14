import { Schema, model } from 'mongoose';

const SettingsSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    temperature: {
      type: Number,
      default: 0.7,
      min: 0,
      max: 2,
    },
    speakingSpeed: {
      type: Number,
      default: 1.0,
      min: 0.5,
      max: 2.0,
    },
    aiPersonality: {
      type: String,
      default: 'You are a helpful, friendly, and natural-sounding voice assistant. Give concise and conversational replies, as your response will be read aloud.',
    },
    activeVoiceId: {
      type: String,
      default: 'default',
    },
    theme: {
      type: String,
      enum: ['light', 'dark'],
      default: 'dark',
    },
    openaiApiKey: {
      type: String,
      default: '',
    },
    elevenlabsApiKey: {
      type: String,
      default: '',
    },
    gradiumApiKey: {
      type: String,
      default: '',
    },
    useUserKeys: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default model('Settings', SettingsSchema);

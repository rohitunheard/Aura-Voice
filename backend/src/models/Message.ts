import { Schema, model } from 'mongoose';

const MessageSchema = new Schema(
  {
    chatId: {
      type: Schema.Types.ObjectId,
      ref: 'Chat',
      required: true,
      index: true,
    },
    sender: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    audioUrl: {
      type: String,
      default: '',
    },
    duration: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export default model('Message', MessageSchema);

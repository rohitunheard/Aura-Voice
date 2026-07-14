export interface IUser {
  _id: string;
  id?: string;
  name: string;
  email: string;
  createdAt?: string;
}

export interface IVoiceProfile {
  _id: string;
  id?: string;
  userId: string;
  name: string;
  description?: string;
  voiceId: string; // ElevenLabs voice ID or local identifier
  provider: 'elevenlabs' | 'fallback' | 'local' | 'gradium';
  isActive: boolean;
  sampleUrls: string[];
  refText?: string;
  createdAt: string;
}

export interface ISettings {
  _id?: string;
  userId: string;
  temperature: number;
  speakingSpeed: number; // e.g., 1.0
  aiPersonality: string; // System prompt instructions
  activeVoiceId: string; // Reference to IVoiceProfile id or standard voice
  theme: 'light' | 'dark';
  openaiApiKey?: string;
  elevenlabsApiKey?: string;
  gradiumApiKey?: string;
  useUserKeys: boolean;
}

export interface IMessage {
  _id: string;
  id?: string;
  chatId: string;
  sender: 'user' | 'assistant';
  text: string;
  audioUrl?: string; // If audio was generated
  duration?: number; // In seconds
  createdAt: string;
}

export interface IChat {
  _id: string;
  id?: string;
  userId: string;
  title: string;
  isPinned: boolean;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
  messagesCount?: number;
}

export interface IDashboardStats {
  totalMessages: number;
  totalConversations: number;
  totalVoiceProfiles: number;
  usageMinutes: number;
}

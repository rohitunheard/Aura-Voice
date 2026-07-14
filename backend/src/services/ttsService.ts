import axios from 'axios';
import fs from 'fs';
import FormData from 'form-data';
import VoiceProfile from '../models/VoiceProfile';
import path from 'path';

export interface ITtsProvider {
  generateSpeech(text: string, voiceId: string, speed?: number): Promise<Buffer | null>;
  cloneVoice(name: string, samplePaths: string[]): Promise<string>;
  deleteVoice(voiceId: string): Promise<boolean>;
}

class ElevenLabsProvider implements ITtsProvider {
  private apiKey: string;
  private baseUrl = 'https://api.elevenlabs.io/v1';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generateSpeech(text: string, voiceId: string, speed: number = 1.0): Promise<Buffer | null> {
    try {
      const response = await axios({
        method: 'POST',
        url: `${this.baseUrl}/text-to-speech/${voiceId}`,
        headers: {
          'xi-api-key': this.apiKey,
          'Content-Type': 'application/json',
          accept: 'audio/mpeg',
        },
        data: {
          text,
          model_id: 'eleven_monolingual_v1',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            speed: speed,
          },
        },
        responseType: 'arraybuffer',
      });
      return Buffer.from(response.data);
    } catch (error: any) {
      console.error('ElevenLabs Speech Generation Error:', error.response?.data?.toString() || error.message);
      throw new Error('ElevenLabs TTS failed');
    }
  }

  async cloneVoice(name: string, samplePaths: string[]): Promise<string> {
    try {
      const form = new FormData();
      form.append('name', name);
      form.append('description', `Cloned voice profile for ${name}`);

      for (const samplePath of samplePaths) {
        form.append('files', fs.createReadStream(samplePath));
      }

      const response = await axios.post(`${this.baseUrl}/voices/add`, form, {
        headers: {
          'xi-api-key': this.apiKey,
          ...form.getHeaders(),
        },
      });

      return response.data.voice_id;
    } catch (error: any) {
      console.error('ElevenLabs Voice Cloning Error:', error.response?.data || error.message);
      throw new Error('ElevenLabs voice cloning failed');
    }
  }

  async deleteVoice(voiceId: string): Promise<boolean> {
    try {
      await axios.delete(`${this.baseUrl}/voices/${voiceId}`, {
        headers: {
          'xi-api-key': this.apiKey,
        },
      });
      return true;
    } catch (error: any) {
      console.error('ElevenLabs Voice Deletion Error:', error.response?.data || error.message);
      return false;
    }
  }
}

// Local open-source provider stub (F5-TTS, Coqui, or standard local server)
class LocalTtsProvider implements ITtsProvider {
  private localApiUrl: string;

  constructor(url: string = 'http://localhost:8000') {
    this.localApiUrl = url || 'http://localhost:8000';
  }

  async generateSpeech(text: string, voiceId: string, speed: number = 1.0): Promise<Buffer | null> {
    try {
      const profile = await VoiceProfile.findOne({ voiceId });
      if (!profile || profile.sampleUrls.length === 0) {
        console.warn('Voice profile or sample files not found for:', voiceId);
        return null;
      }

      // Convert URL back to absolute file path on disk
      const sampleUrl = profile.sampleUrls[0];
      const filename = sampleUrl.split('/uploads/')[1];
      if (!filename) return null;
      const refAudioPath = path.join(__dirname, '../../uploads', filename);

      const refText = profile.refText || 'This is a sample recording of my voice.';

      const response = await axios.post(`${this.localApiUrl}/v1/tts`, {
        text,
        ref_audio_path: refAudioPath,
        ref_text: refText,
        speed,
      }, {
        responseType: 'arraybuffer',
      });
      return Buffer.from(response.data);
    } catch (error: any) {
      console.warn('Local F5-TTS Server request failed, falling back to browser synthesis.', error.message);
      return null;
    }
  }

  async cloneVoice(name: string, samplePaths: string[]): Promise<string> {
    // Generate a local mock id
    return `local_${Date.now()}`;
  }

  async deleteVoice(voiceId: string): Promise<boolean> {
    return true;
  }
}

// Fallback Provider: returns null for audio buffer (forcing frontend Web Speech synthesis fallback)
class FallbackProvider implements ITtsProvider {
  async generateSpeech(text: string, voiceId: string): Promise<Buffer | null> {
    return null;
  }
  async cloneVoice(name: string): Promise<string> {
    return `fallback_${Date.now()}`;
  }
  async deleteVoice(): Promise<boolean> {
    return true;
  }
}

class GradiumTtsProvider implements ITtsProvider {
  private apiKey: string;
  private baseUrl: string = 'https://api.gradium.ai/api';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generateSpeech(text: string, voiceId: string, speed: number = 1.0): Promise<Buffer | null> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/post/speech/tts`,
        {
          text,
          voice_id: voiceId,
          output_format: 'wav',
          only_audio: true,
        },
        {
          headers: {
            'x-api-key': this.apiKey,
            'Content-Type': 'application/json',
          },
          responseType: 'arraybuffer',
        }
      );
      return Buffer.from(response.data);
    } catch (error: any) {
      console.error('Gradium TTS Generation Error:', error.response?.data || error.message);
      return null;
    }
  }

  async cloneVoice(name: string, samplePaths: string[]): Promise<string> {
    try {
      if (samplePaths.length === 0) {
        throw new Error('No sample audio file provided');
      }

      const form = new FormData();
      form.append('audio_file', fs.createReadStream(samplePaths[0]));
      form.append('name', name);
      form.append('description', `Cloned custom voice: ${name}`);

      const response = await axios.post(`${this.baseUrl}/voices`, form, {
        headers: {
          'x-api-key': this.apiKey,
          ...form.getHeaders(),
        },
      });

      if (!response.data.uid) {
        throw new Error('Gradium response did not contain voice uid');
      }

      return response.data.uid;
    } catch (error: any) {
      console.error('Gradium Voice Cloning Error:', error.response?.data || error.message);
      throw new Error('Gradium voice cloning failed');
    }
  }

  async deleteVoice(voiceId: string): Promise<boolean> {
    try {
      await axios.delete(`${this.baseUrl}/voices/${voiceId}`, {
        headers: {
          'x-api-key': this.apiKey,
        },
      });
      return true;
    } catch (error: any) {
      console.error('Gradium Voice Deletion Error:', error.response?.data || error.message);
      return false;
    }
  }
}

export class TtsService {
  static getProvider(providerName: string, apiKey?: string): ITtsProvider {
    if (providerName === 'elevenlabs' && apiKey) {
      return new ElevenLabsProvider(apiKey);
    }
    if (providerName === 'gradium' && apiKey) {
      return new GradiumTtsProvider(apiKey);
    }
    if (providerName === 'local') {
      return new LocalTtsProvider(process.env.LOCAL_TTS_URL);
    }
    return new FallbackProvider();
  }
}

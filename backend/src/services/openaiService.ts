import axios from 'axios';
import fs from 'fs';
import FormData from 'form-data';

export class OpenAiService {
  private static getProviderConfig(apiKey: string) {
    const isGroq = apiKey.trim().startsWith('gsk_');
    return {
      baseUrl: isGroq ? 'https://api.groq.com/openai/v1' : 'https://api.openai.com/v1',
      chatModel: isGroq ? 'llama-3.1-8b-instant' : 'gpt-4o-mini',
      sttModel: isGroq ? 'whisper-large-v3' : 'whisper-1',
    };
  }

  /**
   * Transcribe an audio file using Whisper API (OpenAI or Groq)
   */
  static async transcribeAudio(filePath: string, apiKey: string): Promise<string> {
    try {
      const config = this.getProviderConfig(apiKey);
      const form = new FormData();
      form.append('file', fs.createReadStream(filePath));
      form.append('model', config.sttModel);

      const response = await axios.post(`${config.baseUrl}/audio/transcriptions`, form, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          ...form.getHeaders(),
        },
      });

      return response.data.text;
    } catch (error: any) {
      console.error('Transcription Error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.error?.message || 'Speech-to-Text transcription failed');
    }
  }

  /**
   * Get standard chat completion
   */
  static async getChatCompletion(
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
    systemPrompt: string,
    temperature: number,
    apiKey: string
  ): Promise<string> {
    try {
      const config = this.getProviderConfig(apiKey);
      const formattedMessages = [
        { role: 'system', content: systemPrompt },
        ...messages,
      ];

      const response = await axios.post(
        `${config.baseUrl}/chat/completions`,
        {
          model: config.chatModel,
          messages: formattedMessages,
          temperature,
        },
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data.choices[0].message.content;
    } catch (error: any) {
      console.error('Chat Completion Error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.error?.message || 'Chat Completion failed');
    }
  }

  /**
   * Streams a chat completion response (for Server Sent Events)
   */
  static async getStreamedChatCompletion(
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
    systemPrompt: string,
    temperature: number,
    apiKey: string
  ): Promise<any> {
    try {
      const config = this.getProviderConfig(apiKey);
      const formattedMessages = [
        { role: 'system', content: systemPrompt },
        ...messages,
      ];

      const response = await axios({
        method: 'POST',
        url: `${config.baseUrl}/chat/completions`,
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        data: {
          model: config.chatModel,
          messages: formattedMessages,
          temperature,
          stream: true,
        },
        responseType: 'stream',
      });

      return response.data;
    } catch (error: any) {
      console.error('Streaming Error:', error.message);
      throw new Error('Streaming failed');
    }
  }
}

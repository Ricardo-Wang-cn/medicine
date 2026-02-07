
import { GoogleGenAI, Modality } from "@google/genai";

export class GeminiTTSService {
  private ai: GoogleGenAI | null = null;
  private audioContext: AudioContext | null = null;

  constructor() {}

  private initAI() {
    if (!this.ai) {
      // Vite 会在构建时将此处替换为实际的 Key 字符串
      const apiKey = process.env.API_KEY;
      if (!apiKey) {
        console.error("未检测到 API_KEY 环境变量");
        return null;
      }
      this.ai = new GoogleGenAI({ apiKey });
    }
    return this.ai;
  }

  private async getAudioContext() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 24000
      });
    }
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
    return this.audioContext;
  }

  async speak(text: string): Promise<void> {
    const ai = this.initAI();
    if (!ai) return;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `请用温柔、缓慢、清晰且非常大声的中文说：${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' }, 
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) return;

      const ctx = await this.getAudioContext();
      const audioBuffer = await this.decodeRawPCM(base64Audio, ctx);
      
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.start();
    } catch (error) {
      console.error("语音生成失败:", error);
    }
  }

  private async decodeRawPCM(base64: string, ctx: AudioContext): Promise<AudioBuffer> {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    const dataInt16 = new Int16Array(bytes.buffer);
    const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < dataInt16.length; i++) {
      channelData[i] = dataInt16[i] / 32768.0;
    }
    return buffer;
  }
}

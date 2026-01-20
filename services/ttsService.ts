
// 使用代理 URL 避免 CORS 问题
const API_BASE_URL = import.meta.env.DEV 
  ? "/api/tts"  // 开发环境使用 Vite 代理
  : "https://dashscope.aliyuncs.com/compatible-mode/v1"; // 生产环境直接调用（需要配置 CORS）

// TTS 模型列表（按优先级排序）- 非实时语音合成
const TTS_MODELS = [
  "qwen3-tts-flash",
  "qwen3-tts-flash-2025-11-27",
  "qwen3-tts-flash-2025-09-18"
];

const VOICE = "Jennifer";
const LANGUAGE_TYPE = "English";

// 获取 API Key
const getApiKey = () => {
  return process.env.DASHSCOPE_API_KEY || '';
};

let audioContext: AudioContext | null = null;
const audioCache = new Map<string, AudioBuffer>();
let currentAudioSource: AudioBufferSourceNode | null = null; // 跟踪当前播放的音频源
let speechSynthesisActive = false; // 跟踪浏览器 TTS 是否在播放

// 初始化并恢复 AudioContext
async function getAudioContext(): Promise<AudioContext> {
  if (!audioContext) {
    // 使用默认采样率，让浏览器自动选择最佳采样率
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  
  // 确保 AudioContext 处于运行状态
  if (audioContext.state === 'suspended') {
    try {
      await audioContext.resume();
      console.log('AudioContext resumed');
    } catch (e) {
      console.warn('Failed to resume AudioContext:', e);
    }
  }
  
  return audioContext;
}

// 将 ArrayBuffer 转换为 AudioBuffer
async function decodeAudioData(audioData: ArrayBuffer, ctx: AudioContext): Promise<AudioBuffer> {
  try {
    // 尝试使用 Web Audio API 解码
    return await ctx.decodeAudioData(audioData);
  } catch (e) {
    console.error("Failed to decode audio data:", e);
    // 如果解码失败，可能是格式问题，尝试其他方法
    throw e;
  }
}

// 判断错误是否应该重试（配额限制、限流等）
function shouldRetryTTS(error: any, statusCode?: number): boolean {
  if (statusCode === 429 || statusCode === 503) {
    return true; // 限流或服务不可用
  }
  const errorMsg = error?.message || error?.toString() || '';
  return errorMsg.includes('429') || 
         errorMsg.includes('quota') || 
         errorMsg.includes('rate limit') ||
         errorMsg.includes('503') ||
         errorMsg.includes('service unavailable');
}

// 调用 TTS API（支持模型轮询）
async function callTTSService(text: string): Promise<AudioBuffer> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("DASHSCOPE_API_KEY is not configured");
  }

  let lastError: Error | null = null;

  // 按优先级尝试每个模型
  for (let i = 0; i < TTS_MODELS.length; i++) {
    const model = TTS_MODELS[i];
    
    try {
      // 构建请求 URL
      const url = import.meta.env.DEV 
        ? API_BASE_URL  // 开发环境：使用代理，不需要完整路径
        : "https://dashscope.aliyuncs.com/api/v1/services/audio/tts"; // 生产环境：完整路径
      
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      
      // 只在生产环境添加 Authorization（开发环境由代理添加）
      if (!import.meta.env.DEV) {
        headers["Authorization"] = `Bearer ${apiKey}`;
      }
      
      // 构建请求体 - 阿里云原生 TTS API 格式（input 必须是 JSON 对象）
      const requestBody = {
        model: model,
        input: {
          text: text
        },
        parameters: {
          voice: VOICE,
          format: "mp3",
          sample_rate: 24000,
          speed: 1.0,
          language_type: LANGUAGE_TYPE
        }
      };
      
      const response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        const error = new Error(`TTS API error: ${response.status} - ${errorText}`);
        
        // 如果是最后一个模型或错误不应该重试，直接抛出
        if (i === TTS_MODELS.length - 1 || !shouldRetryTTS(error, response.status)) {
          throw error;
        }
        
        // 记录错误，继续尝试下一个模型
        lastError = error;
        console.warn(`TTS Model ${model} failed, trying next model...`, error);
        continue;
      }

      // 获取音频数据
      const audioData = await response.arrayBuffer();
      const ctx = await getAudioContext();
      
      // 检查 Content-Type 来确定音频格式
      const contentType = response.headers.get('content-type') || '';
      console.log(`TTS Response Content-Type: ${contentType}, Size: ${audioData.byteLength} bytes`);
      
      // 使用 Web Audio API 解码音频数据（支持 MP3, WAV 等标准格式）
      let buffer: AudioBuffer;
      try {
        buffer = await decodeAudioData(audioData, ctx);
      } catch (decodeError) {
        console.error('AudioBuffer decode failed:', decodeError);
        throw new Error(`Audio format not supported: ${contentType}`);
      }
      
      // 如果成功，记录使用的模型（仅在开发环境）
      if (process.env.NODE_ENV === 'development') {
        console.log(`Successfully used TTS model: ${model} for text: "${text.substring(0, 20)}..."`);
      }
      
      return buffer;
    } catch (error: any) {
      // 如果是最后一个模型或错误不应该重试，直接抛出
      if (i === TTS_MODELS.length - 1 || !shouldRetryTTS(error)) {
        throw error;
      }
      
      // 记录错误，继续尝试下一个模型
      lastError = error;
      console.warn(`TTS Model ${model} failed, trying next model...`, error);
    }
  }

  // 所有模型都失败，抛出最后一个错误
  throw lastError || new Error("All TTS models failed");
}

export const preloadSpeech = async (text: string, voice: 'Zephyr' | 'Kore' | 'Puck' = 'Zephyr') => {
  if (!text || audioCache.has(text)) return;
  
  const apiKey = getApiKey();
  if (!apiKey) {
    console.warn("DASHSCOPE_API_KEY is not configured, skipping TTS");
    return;
  }

  try {
    const buffer = await callTTSService(text);
    audioCache.set(text, buffer);
  } catch (e: any) {
    // Gracefully handle errors
    if (e.message?.includes('429') || e.message?.includes('quota')) {
      console.warn("TTS Quota exceeded. Skipping audio for:", text);
    } else {
      console.error("Preload failed for text:", text, e);
    }
  }
};

// 浏览器原生 TTS 兜底方案
function speakWithBrowserTTS(text: string): Promise<number> {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) {
      console.warn('Browser does not support speechSynthesis');
      resolve(1);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    
    // 尝试使用英语女声
    const voices = speechSynthesis.getVoices();
    const englishVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Female')) 
                      || voices.find(v => v.lang.startsWith('en'));
    if (englishVoice) {
      utterance.voice = englishVoice;
    }

    utterance.onend = () => {
      speechSynthesisActive = false;
      const duration = text.split(' ').length / 2.5;
      resolve(duration);
    };

    utterance.onerror = (error) => {
      speechSynthesisActive = false;
      console.warn('Browser TTS error:', error);
      resolve(1);
    };

    speechSynthesisActive = true;
    speechSynthesis.speak(utterance);
    console.log(`Using browser TTS for: "${text.substring(0, 30)}..."`);
  });
}

export const speak = async (text: string, voice: 'Zephyr' | 'Kore' | 'Puck' = 'Zephyr'): Promise<number> => {
  if (!text) return 0;
  
  // 停止之前的播放
  stopAll();
  
  try {
    // 确保 AudioContext 已恢复
    const ctx = await getAudioContext();

    let buffer = audioCache.get(text);
    if (!buffer) {
      // 如果缓存中没有，先预加载
      await preloadSpeech(text, voice);
      buffer = audioCache.get(text);
    }

    if (buffer) {
      // 再次确保 AudioContext 处于运行状态
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      
      // 保存当前音频源
      currentAudioSource = source;
      
      // 添加错误处理
      source.onended = () => {
        currentAudioSource = null;
        console.log('Audio playback completed');
      };
      
      source.start(0);
      
      console.log(`Playing audio for: "${text.substring(0, 30)}..." (duration: ${buffer.duration.toFixed(2)}s)`);
      return buffer.duration;
    } else {
      console.warn('Audio buffer not found, falling back to browser TTS');
      return await speakWithBrowserTTS(text);
    }
  } catch (e: any) {
    console.error("Speech playback failed, falling back to browser TTS:", e);
    // 使用浏览器原生 TTS 作为兜底
    return await speakWithBrowserTTS(text);
  }
};

// 停止所有音频播放
export const stopAll = () => {
  // 停止 Web Audio API 播放
  if (currentAudioSource) {
    try {
      currentAudioSource.stop();
      currentAudioSource.disconnect();
    } catch (e) {
      // 可能已经停止，忽略错误
    }
    currentAudioSource = null;
  }
  
  // 停止浏览器 TTS
  if (speechSynthesisActive && 'speechSynthesis' in window) {
    speechSynthesis.cancel();
    speechSynthesisActive = false;
  }
};

import { TranslationResult, WordTranslation, AIModelConfig } from '../types';

interface TranslationProvider {
  translate(text: string, targetLang: string, sourceLang: string): Promise<TranslationResult>;
  translateWord(text: string, targetLang: string): Promise<WordTranslation>;
}

class AITranslationProvider implements TranslationProvider {
  private config: AIModelConfig;

  constructor(config: AIModelConfig) {
    this.config = config;
  }

  async translate(text: string, targetLang: string, sourceLang: string): Promise<TranslationResult> {
    if (!this.config.apiKey) {
      throw new Error('API Key 未配置');
    }

    const prompt = this.buildTranslationPrompt(text, targetLang, sourceLang);
    
    try {
      const response = await this.callAI(prompt);
      return {
        original: text,
        translated: response,
        detectedLanguage: sourceLang === 'auto' ? undefined : sourceLang,
      };
    } catch (error) {
      console.error('AI 翻译失败:', error);
      throw error;
    }
  }

  async translateWord(text: string, targetLang: string): Promise<WordTranslation> {
    if (!this.config.apiKey) {
      throw new Error('API Key 未配置');
    }

    const prompt = this.buildWordPrompt(text, targetLang);
    
    try {
      const response = await this.callAI(prompt);
      return this.parseWordResponse(response, text);
    } catch (error) {
      console.error('AI 单词翻译失败:', error);
      throw error;
    }
  }

  private buildTranslationPrompt(text: string, targetLang: string, sourceLang: string): string {
    const langNames: Record<string, string> = {
      'zh-CN': '简体中文',
      'zh-TW': '繁体中文',
      'en': '英语',
      'ja': '日语',
      'ko': '韩语',
      'fr': '法语',
      'de': '德语',
      'es': '西班牙语',
      'ru': '俄语',
      'ar': '阿拉伯语',
    };

    const targetName = langNames[targetLang] || targetLang;
    const sourceName = sourceLang === 'auto' ? '自动检测' : (langNames[sourceLang] || sourceLang);

    return `请将以下${sourceName}文本翻译为${targetName}，请直接返回翻译结果，不要添加任何解释或说明：

${text}`;
  }

  private buildWordPrompt(word: string, targetLang: string): string {
    const langNames: Record<string, string> = {
      'zh-CN': '简体中文',
      'zh-TW': '繁体中文',
      'en': '英语',
    };

    const targetName = langNames[targetLang] || targetLang;

    return `请查询单词"${word}"的详细释义，以JSON格式返回，包含以下字段：
- word: 单词本身
- phonetic: 音标（如果有）
- meanings: 词义数组，每个词义包含：
  - partOfSpeech: 词性
  - definitions: 定义数组
  - synonyms: 同义词数组（可选）
  - antonyms: 反义词数组（可选）
- examples: 例句数组（可选）

请只返回JSON，不要其他内容。`;
  }

  private async callAI(prompt: string): Promise<string> {
    const { provider, apiKey, baseUrl, model } = this.config;
    
    let url: string;
    let requestBody: Record<string, any>;

    switch (provider) {
      case 'openai':
        url = `${baseUrl}/chat/completions`;
        requestBody = {
          model,
          messages: [
            { role: 'user', content: prompt }
          ],
          temperature: 0.3,
        };
        break;
      case 'claude':
        url = `${baseUrl}/v1/messages`;
        requestBody = {
          model,
          max_tokens: 4096,
          messages: [
            { role: 'user', content: prompt }
          ],
        };
        break;
      case 'gemini':
        url = `${baseUrl}/v1beta/models/${model}:generateContent?key=${apiKey}`;
        requestBody = {
          contents: [
            { parts: [{ text: prompt }] }
          ],
        };
        break;
      case 'custom':
        url = `${baseUrl}/chat/completions`;
        requestBody = {
          model,
          messages: [
            { role: 'user', content: prompt }
          ],
        };
        break;
      default:
        throw new Error('不支持的 AI 提供商');
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (provider !== 'gemini') {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `API 请求失败: ${response.status}`);
    }

    const data = await response.json();
    return this.extractResponse(data, provider);
  }

  private extractResponse(data: any, provider: string): string {
    switch (provider) {
      case 'openai':
      case 'custom':
        return data.choices?.[0]?.message?.content || '';
      case 'claude':
        return data.content?.[0]?.text || '';
      case 'gemini':
        return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      default:
        return '';
    }
  }

  private parseWordResponse(response: string, word: string): WordTranslation {
    try {
      const jsonMatch = response.match(/[\s\S]*(\{[\s\S]*\})[\s\S]*/);
      const jsonStr = jsonMatch ? jsonMatch[1] : response;
      const parsed = JSON.parse(jsonStr);
      
      return {
        word: parsed.word || word,
        phonetic: parsed.phonetic,
        meanings: parsed.meanings || [],
        examples: parsed.examples,
      };
    } catch {
      return {
        word,
        meanings: [{
          partOfSpeech: '',
          definitions: [response],
        }],
      };
    }
  }
}

export async function translateText(
  text: string,
  aiConfig: AIModelConfig,
  targetLang: string = 'zh-CN',
  sourceLang: string = 'auto'
): Promise<TranslationResult> {
  const provider = new AITranslationProvider(aiConfig);
  return provider.translate(text, targetLang, sourceLang);
}

export async function translateWord(
  text: string,
  aiConfig: AIModelConfig,
  targetLang: string = 'zh-CN'
): Promise<WordTranslation> {
  const provider = new AITranslationProvider(aiConfig);
  return provider.translateWord(text, targetLang);
}

export function playAudio(text: string, lang: string = 'en-US'): void {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

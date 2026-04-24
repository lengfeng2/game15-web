export interface TranslationConfig {
  targetLanguage: string;
  sourceLanguage: string;
  showBilingual: boolean;
  bilingualStyle: 'below' | 'side-by-side';
  enabled: boolean;
}

export interface AIModelConfig {
  provider: 'openai' | 'claude' | 'gemini' | 'custom';
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface TranslationResult {
  original: string;
  translated: string;
  detectedLanguage?: string;
  confidence?: number;
}

export interface WordTranslation {
  word: string;
  phonetic?: string;
  meanings: WordMeaning[];
  examples?: string[];
  audioUrl?: string;
}

export interface WordMeaning {
  partOfSpeech: string;
  definitions: string[];
  synonyms?: string[];
  antonyms?: string[];
}

export interface SelectionInfo {
  text: string;
  range: Range;
  rect: DOMRect;
}

export interface Message {
  type: 'TRANSLATE_TEXT' | 'GET_CONFIG' | 'SET_CONFIG' | 'GET_AI_CONFIG' | 'SET_AI_CONFIG' | 'TRANSLATE_PARAGRAPH' | 'GET_SELECTION' | 'PLAY_AUDIO';
  payload?: any;
}

export interface StoredConfig {
  translation: TranslationConfig;
  ai: AIModelConfig;
}

export const DEFAULT_TRANSLATION_CONFIG: TranslationConfig = {
  targetLanguage: 'zh-CN',
  sourceLanguage: 'auto',
  showBilingual: true,
  bilingualStyle: 'below',
  enabled: true,
};

export const DEFAULT_AI_CONFIG: AIModelConfig = {
  provider: 'openai',
  apiKey: '',
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-3.5-turbo',
};

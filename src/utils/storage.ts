import { StoredConfig, DEFAULT_TRANSLATION_CONFIG, DEFAULT_AI_CONFIG } from '../types';

export const StorageKeys = {
  CONFIG: 'immersive_translate_config',
  HISTORY: 'immersive_translate_history',
};

export async function getStoredConfig(): Promise<StoredConfig> {
  try {
    const result = await chrome.storage.local.get(StorageKeys.CONFIG);
    if (result[StorageKeys.CONFIG]) {
      return result[StorageKeys.CONFIG] as StoredConfig;
    }
  } catch (error) {
    console.error('Failed to get config:', error);
  }
  
  return {
    translation: { ...DEFAULT_TRANSLATION_CONFIG },
    ai: { ...DEFAULT_AI_CONFIG },
  };
}

export async function setStoredConfig(config: Partial<StoredConfig>): Promise<void> {
  try {
    const currentConfig = await getStoredConfig();
    const newConfig: StoredConfig = {
      translation: { ...currentConfig.translation, ...config.translation },
      ai: { ...currentConfig.ai, ...config.ai },
    };
    await chrome.storage.local.set({ [StorageKeys.CONFIG]: newConfig });
  } catch (error) {
    console.error('Failed to set config:', error);
  }
}

export async function clearStorage(): Promise<void> {
  try {
    await chrome.storage.local.clear();
  } catch (error) {
    console.error('Failed to clear storage:', error);
  }
}

import React, { useState, useEffect } from 'react';
import { StoredConfig, TranslationConfig, AIModelConfig } from '../types';

const LANGUAGES = [
  { value: 'zh-CN', label: '简体中文' },
  { value: 'zh-TW', label: '繁体中文' },
  { value: 'en', label: '英语' },
  { value: 'ja', label: '日语' },
  { value: 'ko', label: '韩语' },
  { value: 'fr', label: '法语' },
  { value: 'de', label: '德语' },
  { value: 'es', label: '西班牙语' },
  { value: 'ru', label: '俄语' },
];

const BILINGUAL_STYLES = [
  { value: 'below', label: '译文在下方' },
  { value: 'side-by-side', label: '双语对照' },
];

function App() {
  const [config, setConfig] = useState<StoredConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadConfig();
  }, []);

  async function loadConfig() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_CONFIG' });
      if (response?.success) {
        setConfig(response.data);
      }
    } catch (error) {
      console.error('加载配置失败:', error);
    } finally {
      setLoading(false);
    }
  }

  async function saveConfig(partialConfig: Partial<StoredConfig>) {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'SET_CONFIG',
        payload: partialConfig,
      });
      if (response?.success) {
        setConfig(response.data);
        
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id) {
          chrome.tabs.sendMessage(tab.id, {
            type: 'UPDATE_CONFIG',
            payload: response.data,
          }).catch(() => {});
        }
      }
    } catch (error) {
      console.error('保存配置失败:', error);
    }
  }

  const toggleEnabled = () => {
    if (!config) return;
    saveConfig({
      translation: { ...config.translation, enabled: !config.translation.enabled },
    });
  };

  const updateTranslationConfig = (updates: Partial<TranslationConfig>) => {
    if (!config) return;
    saveConfig({
      translation: { ...config.translation, ...updates },
    });
  };

  const openOptionsPage = () => {
    chrome.runtime.openOptionsPage();
  };

  const translateCurrentPage = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, { type: 'TRANSLATE_PAGE' }).catch(() => {});
      window.close();
    }
  };

  if (loading) {
    return (
      <div className="popup-container" style={{ textAlign: 'center', padding: '40px' }}>
        加载中...
      </div>
    );
  }

  if (!config) {
    return (
      <div className="popup-container" style={{ textAlign: 'center', padding: '40px' }}>
        无法加载配置
      </div>
    );
  }

  const isApiConfigured = config.ai.apiKey.length > 0;

  return (
    <div className="popup-container">
      <div className="popup-header">
        <span className="popup-title">沉浸式翻译</span>
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={config.translation.enabled}
            onChange={toggleEnabled}
          />
          <span className="toggle-slider"></span>
        </label>
      </div>

      <div className="section">
        <div className="section-title">翻译设置</div>
        
        <div className="setting-row">
          <span className="setting-label">目标语言</span>
          <select
            className="setting-select"
            value={config.translation.targetLanguage}
            onChange={(e) => updateTranslationConfig({ targetLanguage: e.target.value })}
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <div className="setting-row">
          <span className="setting-label">显示方式</span>
          <select
            className="setting-select"
            value={config.translation.bilingualStyle}
            onChange={(e) => updateTranslationConfig({ 
              bilingualStyle: e.target.value as 'below' | 'side-by-side' 
            })}
          >
            {BILINGUAL_STYLES.map((style) => (
              <option key={style.value} value={style.value}>
                {style.label}
              </option>
            ))}
          </select>
        </div>

        <div className="setting-row">
          <span className="setting-label">双语显示</span>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={config.translation.showBilingual}
              onChange={(e) => updateTranslationConfig({ showBilingual: e.target.checked })}
            />
            <span className="toggle-slider"></span>
          </label>
        </div>
      </div>

      <div className="section">
        <div className="section-title">AI 模型</div>
        <div className="api-status">
          <span className={`api-status-indicator ${isApiConfigured ? 'configured' : 'not-configured'}`}></span>
          <span className="api-status-text">
            {isApiConfigured ? '已配置' : '未配置，请点击设置'}
          </span>
        </div>
      </div>

      <div className="action-buttons">
        <button className="action-btn primary" onClick={translateCurrentPage}>
          翻译当前页面
        </button>
        <button className="action-btn secondary" onClick={openOptionsPage}>
          高级设置
        </button>
      </div>

      <div className="footer">
        <span className="footer-link" onClick={openOptionsPage}>
          打开设置页面
        </span>
      </div>
    </div>
  );
}

export default App;

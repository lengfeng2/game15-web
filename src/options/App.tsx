import React, { useState, useEffect } from 'react';
import { StoredConfig, AIModelConfig, TranslationConfig } from '../types';

const AI_PROVIDERS = [
  {
    value: 'openai',
    label: 'OpenAI',
    description: '支持 GPT-3.5-turbo, GPT-4 等模型',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-3.5-turbo',
    helpText: '前往 <a href="https://platform.openai.com/api-keys" target="_blank">OpenAI 官网</a> 获取 API Key',
  },
  {
    value: 'claude',
    label: 'Claude (Anthropic)',
    description: '支持 Claude 3 Opus, Claude 3 Sonnet 等模型',
    defaultBaseUrl: 'https://api.anthropic.com',
    defaultModel: 'claude-3-sonnet-20240229',
    helpText: '前往 <a href="https://console.anthropic.com/settings/keys" target="_blank">Anthropic 官网</a> 获取 API Key',
  },
  {
    value: 'gemini',
    label: 'Google Gemini',
    description: '支持 Gemini Pro, Gemini Ultra 等模型',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com',
    defaultModel: 'gemini-pro',
    helpText: '前往 <a href="https://makersuite.google.com/app/apikey" target="_blank">Google AI Studio</a> 获取 API Key',
  },
  {
    value: 'custom',
    label: '自定义 API',
    description: '支持兼容 OpenAI API 格式的自定义端点',
    defaultBaseUrl: '',
    defaultModel: '',
    helpText: '输入兼容 OpenAI API 格式的 API 地址和模型名称',
  },
];

const MODELS_BY_PROVIDER: Record<string, { name: string; description: string }[]> = {
  openai: [
    { name: 'gpt-4o', description: '最新旗舰模型，多模态能力强' },
    { name: 'gpt-4-turbo', description: '快速高效的 GPT-4 模型' },
    { name: 'gpt-4', description: 'GPT-4 标准版' },
    { name: 'gpt-3.5-turbo', description: '快速经济的选择' },
    { name: 'gpt-3.5-turbo-16k', description: '支持长上下文' },
  ],
  claude: [
    { name: 'claude-3-5-sonnet-20241022', description: '最新的 Claude 3.5 Sonnet' },
    { name: 'claude-3-opus-20240229', description: '最强 Claude 模型' },
    { name: 'claude-3-sonnet-20240229', description: '平衡性能与速度' },
    { name: 'claude-3-haiku-20240307', description: '最快的 Claude 模型' },
  ],
  gemini: [
    { name: 'gemini-1.5-pro', description: '最新旗舰模型，支持长上下文' },
    { name: 'gemini-1.5-flash', description: '快速高效的模型' },
    { name: 'gemini-pro', description: '稳定的 Gemini Pro 模型' },
  ],
};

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
  { value: 'ar', label: '阿拉伯语' },
];

function App() {
  const [config, setConfig] = useState<StoredConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [testResult, setTestResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const [tempAiConfig, setTempAiConfig] = useState<AIModelConfig | null>(null);
  const [tempTranslationConfig, setTempTranslationConfig] = useState<TranslationConfig | null>(null);

  useEffect(() => {
    loadConfig();
  }, []);

  async function loadConfig() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_CONFIG' });
      if (response?.success) {
        setConfig(response.data);
        setTempAiConfig({ ...response.data.ai });
        setTempTranslationConfig({ ...response.data.translation });
      }
    } catch (error) {
      console.error('加载配置失败:', error);
    } finally {
      setLoading(false);
    }
  }

  const selectedProvider = AI_PROVIDERS.find(p => p.value === tempAiConfig?.provider);

  const updateAiConfig = (updates: Partial<AIModelConfig>) => {
    if (!tempAiConfig) return;
    setTempAiConfig({ ...tempAiConfig, ...updates });
    setHasChanges(true);
  };

  const updateTranslationConfig = (updates: Partial<TranslationConfig>) => {
    if (!tempTranslationConfig) return;
    setTempTranslationConfig({ ...tempTranslationConfig, ...updates });
    setHasChanges(true);
  };

  const handleProviderChange = (provider: string) => {
    const providerInfo = AI_PROVIDERS.find(p => p.value === provider);
    if (!tempAiConfig || !providerInfo) return;

    updateAiConfig({
      provider: provider as AIModelConfig['provider'],
      baseUrl: tempAiConfig.baseUrl === '' || tempAiConfig.baseUrl === AI_PROVIDERS.find(p => p.value === tempAiConfig.provider)?.defaultBaseUrl
        ? providerInfo.defaultBaseUrl
        : tempAiConfig.baseUrl,
      model: providerInfo.defaultModel,
    });
  };

  const testConnection = async () => {
    if (!tempAiConfig) return;
    setIsTesting(true);
    setTestResult(null);

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'TRANSLATE_TEXT',
        payload: {
          text: 'Hello',
          targetLang: 'zh-CN',
          sourceLang: 'en',
        },
      });

      if (response?.success) {
        setTestResult({
          type: 'success',
          message: `连接成功！测试翻译结果: "${response.data.translated}"`,
        });
      } else {
        throw new Error(response?.error || '未知错误');
      }
    } catch (error) {
      setTestResult({
        type: 'error',
        message: `连接失败: ${(error as Error).message}`,
      });
    } finally {
      setIsTesting(false);
    }
  };

  const saveConfig = async () => {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'SET_CONFIG',
        payload: {
          ai: tempAiConfig,
          translation: tempTranslationConfig,
        },
      });
      
      if (response?.success) {
        setConfig(response.data);
        setHasChanges(false);
        alert('保存成功！');
        
        const tabs = await chrome.tabs.query({});
        tabs.forEach(tab => {
          if (tab.id) {
            chrome.tabs.sendMessage(tab.id, {
              type: 'UPDATE_CONFIG',
              payload: response.data,
            }).catch(() => {});
          }
        });
      }
    } catch (error) {
      console.error('保存配置失败:', error);
      alert('保存失败: ' + (error as Error).message);
    }
  };

  if (loading) {
    return (
      <div className="options-container" style={{ textAlign: 'center', padding: '100px' }}>
        加载中...
      </div>
    );
  }

  if (!config || !tempAiConfig || !tempTranslationConfig) {
    return (
      <div className="options-container" style={{ textAlign: 'center', padding: '100px' }}>
        无法加载配置
      </div>
    );
  }

  return (
    <div className="options-container">
      <div className="options-header">
        <h1>沉浸式翻译 - 设置</h1>
        <p>配置您的翻译偏好和 AI 模型</p>
      </div>

      <div className="options-card">
        <div className="options-card-header">
          <h2 className="options-card-title">翻译设置</h2>
        </div>
        <div className="options-card-body">
          <div className="form-group">
            <label className="form-label">目标语言</label>
            <select
              className="form-select"
              value={tempTranslationConfig.targetLanguage}
              onChange={(e) => updateTranslationConfig({ targetLanguage: e.target.value })}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
            <div className="form-help">选择翻译后的目标语言</div>
          </div>

          <div className="form-group">
            <label className="form-label">源语言</label>
            <select
              className="form-select"
              value={tempTranslationConfig.sourceLanguage}
              onChange={(e) => updateTranslationConfig({ sourceLanguage: e.target.value })}
            >
              <option value="auto">自动检测</option>
              {LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
            <div className="form-help">选择要翻译的源语言，通常建议使用"自动检测"</div>
          </div>

          <div className="toggle-row">
            <span className="toggle-label">启用沉浸式翻译</span>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={tempTranslationConfig.enabled}
                onChange={(e) => updateTranslationConfig({ enabled: e.target.checked })}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="toggle-row">
            <span className="toggle-label">双语对照显示</span>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={tempTranslationConfig.showBilingual}
                onChange={(e) => updateTranslationConfig({ showBilingual: e.target.checked })}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      <div className="options-card">
        <div className="options-card-header">
          <h2 className="options-card-title">AI 模型配置</h2>
        </div>
        <div className="options-card-body">
          <div className="form-group">
            <label className="form-label">AI 提供商</label>
            <select
              className="form-select"
              value={tempAiConfig.provider}
              onChange={(e) => handleProviderChange(e.target.value)}
            >
              {AI_PROVIDERS.map((provider) => (
                <option key={provider.value} value={provider.value}>
                  {provider.label}
                </option>
              ))}
            </select>
            <div className="form-help">{selectedProvider?.description}</div>
          </div>

          {selectedProvider && (
            <div className="provider-info" dangerouslySetInnerHTML={{ __html: selectedProvider.helpText }} />
          )}

          <div className="form-group">
            <label className="form-label">
              API Key <span className="required">*</span>
            </label>
            <input
              type="password"
              className="form-input"
              placeholder="请输入您的 API Key"
              value={tempAiConfig.apiKey}
              onChange={(e) => updateAiConfig({ apiKey: e.target.value })}
            />
            <div className="form-help">您的 API Key 仅存储在本地浏览器中，不会上传到任何服务器</div>
          </div>

          <div className="form-group">
            <label className="form-label">API 地址</label>
            <input
              type="text"
              className="form-input"
              placeholder="https://api.example.com/v1"
              value={tempAiConfig.baseUrl}
              onChange={(e) => updateAiConfig({ baseUrl: e.target.value })}
            />
            <div className="form-help">
              {selectedProvider?.value === 'custom'
                ? '请输入兼容 OpenAI API 格式的 API 地址'
                : '通常不需要修改，除非您使用代理服务'}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">模型名称</label>
            {selectedProvider?.value === 'custom' ? (
              <input
                type="text"
                className="form-input"
                placeholder="例如: gpt-3.5-turbo"
                value={tempAiConfig.model}
                onChange={(e) => updateAiConfig({ model: e.target.value })}
              />
            ) : (
              <select
                className="form-select"
                value={tempAiConfig.model}
                onChange={(e) => updateAiConfig({ model: e.target.value })}
              >
                {(MODELS_BY_PROVIDER[tempAiConfig.provider] || []).map((model) => (
                  <option key={model.name} value={model.name}>
                    {model.name}
                  </option>
                ))}
              </select>
            )}
            {MODELS_BY_PROVIDER[tempAiConfig.provider] && (
              <div className="model-models">
                {MODELS_BY_PROVIDER[tempAiConfig.provider].map((model) => (
                  <div
                    key={model.name}
                    className={`model-option ${tempAiConfig.model === model.name ? 'selected' : ''}`}
                    onClick={() => updateAiConfig({ model: model.name })}
                  >
                    <div className="model-option-name">{model.name}</div>
                    <div className="model-option-desc">{model.description}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              className="btn btn-secondary"
              onClick={testConnection}
              disabled={isTesting || !tempAiConfig.apiKey}
            >
              {isTesting ? '测试中...' : '测试连接'}
            </button>
          </div>

          {testResult && (
            <div className={`test-result ${testResult.type}`}>
              {testResult.message}
            </div>
          )}
        </div>
      </div>

      <div className="save-button">
        <button className="btn btn-secondary" onClick={loadConfig}>
          重置
        </button>
        <button className="btn btn-primary" onClick={saveConfig} disabled={!hasChanges}>
          保存设置
        </button>
      </div>
    </div>
  );
}

export default App;

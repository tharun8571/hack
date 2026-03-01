'use client';

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ModelResult {
  model: string;
  response: string;
  timeMs: number;
  error?: string;
  score?: number;
}

interface CustomModel {
  id: string;
  name: string;
  modelId: string;
  baseUrl: string;
  apiKey: string;
}

// Map model names to styling info
const MODEL_COLORS = ['#10a37f', '#4285f4', '#a855f7', '#f97316', '#06b6d4', '#ec4899', '#eab308', '#14b8a6', '#f43f5e', '#8b5cf6'];

function getModelMeta(modelName: string, idx?: number) {
  const lower = modelName.toLowerCase();
  if (lower.includes('chatgpt') || lower.includes('gpt'))
    return { icon: 'G', iconClass: 'chatgpt', provider: 'OpenAI', color: '#10a37f' };
  if (lower.includes('gemma'))
    return { icon: 'Gm', iconClass: 'gemma', provider: 'Google via NVIDIA', color: '#4285f4' };
  if (lower.includes('deepseek'))
    return { icon: 'Ds', iconClass: 'deepseek', provider: 'DeepSeek via NVIDIA', color: '#a855f7' };
  if (lower.includes('mistral'))
    return { icon: 'Mi', iconClass: 'mistral', provider: 'Mistral AI via NVIDIA', color: '#f97316' };
  if (lower.includes('qwen'))
    return { icon: 'Qw', iconClass: 'qwen', provider: 'Qwen via NVIDIA', color: '#06b6d4' };
  // Custom models get a dynamic color
  const color = MODEL_COLORS[(idx || 5) % MODEL_COLORS.length];
  const initials = modelName.split(/[\s(]+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
  return { icon: initials, iconClass: 'custom', provider: 'Custom Model', color };
}

export default function Home() {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ModelResult[]>([]);
  const [bestIndex, setBestIndex] = useState<number | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [keys, setKeys] = useState({ openai: '', nvidia: '', deepseek: '', mistral: '', qwen: '' });
  const [toast, setToast] = useState('');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  // Custom models
  const [customModels, setCustomModels] = useState<CustomModel[]>([]);
  const [newModel, setNewModel] = useState<Omit<CustomModel, 'id'>>({
    name: '',
    modelId: '',
    baseUrl: 'https://integrate.api.nvidia.com/v1',
    apiKey: '',
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }, []);

  const addCustomModel = () => {
    if (!newModel.name.trim() || !newModel.modelId.trim() || !newModel.apiKey.trim()) {
      showToast('⚠️ Please fill in Name, Model ID, and API Key');
      return;
    }
    const id = `custom-${Date.now()}`;
    setCustomModels([...customModels, { ...newModel, id }]);
    setNewModel({ name: '', modelId: '', baseUrl: 'https://integrate.api.nvidia.com/v1', apiKey: '' });
    showToast(`✓ Added "${newModel.name}" to comparison`);
  };

  const removeCustomModel = (id: string) => {
    setCustomModels(customModels.filter(m => m.id !== id));
    showToast('✓ Model removed');
  };

  const handleSubmit = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setResults([]);
    setBestIndex(null);

    try {
      const res = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          customKeys: keys,
          customModels: customModels.map(m => ({
            name: m.name,
            modelId: m.modelId,
            baseUrl: m.baseUrl,
            apiKey: m.apiKey,
          })),
        }),
      });

      const data = await res.json();
      if (data.results) {
        setResults(data.results);
        setBestIndex(data.bestModelIndex);
      } else {
        alert('Error: ' + (data.error || 'Failed to fetch responses'));
      }
    } catch (err: any) {
      alert('Network error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    showToast('✓ Response copied to clipboard');
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const totalTime = results.reduce((sum, r) => Math.max(sum, r.timeMs), 0);
  const allModelNames = ['GPT-3.5-turbo', 'Gemma 2-27b', 'DeepSeek V3.2', 'Mistral 7B', 'Qwen 3.5', ...customModels.map(m => m.name)];

  return (
    <main>
      <button
        className="settings-toggle"
        onClick={() => setShowSettings(!showSettings)}
      >
        ⚙️ Settings
      </button>

      <div className={`settings-panel ${showSettings ? 'active' : ''}`}>
        {/* Built-in API Keys */}
        <h3>🔑 Override Built-in API Keys</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--txt-muted)', marginBottom: '1rem' }}>
          Leave blank to use default provided keys
        </p>
        <div className="settings-keys-grid">
          <label>
            OpenAI (GPT-3.5-turbo):
            <input type="password" value={keys.openai} onChange={(e) => setKeys({ ...keys, openai: e.target.value })} placeholder="sk-..." />
          </label>
          <label>
            NVIDIA (Gemma-2-27b):
            <input type="password" value={keys.nvidia} onChange={(e) => setKeys({ ...keys, nvidia: e.target.value })} placeholder="nvapi-..." />
          </label>
          <label>
            NVIDIA (DeepSeek V3.2):
            <input type="password" value={keys.deepseek} onChange={(e) => setKeys({ ...keys, deepseek: e.target.value })} placeholder="nvapi-..." />
          </label>
          <label>
            NVIDIA (Mistral 7B):
            <input type="password" value={keys.mistral} onChange={(e) => setKeys({ ...keys, mistral: e.target.value })} placeholder="nvapi-..." />
          </label>
          <label>
            NVIDIA (Qwen 3.5-397b):
            <input type="password" value={keys.qwen} onChange={(e) => setKeys({ ...keys, qwen: e.target.value })} placeholder="nvapi-..." />
          </label>
        </div>

        {/* Custom Models */}
        <div className="settings-divider" />
        <h3>➕ Add Custom Model</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--txt-muted)', marginBottom: '1rem' }}>
          Add any OpenAI-compatible model API to the comparison
        </p>

        <div className="custom-model-form">
          <div className="custom-model-row">
            <label>
              Display Name *
              <input
                type="text"
                value={newModel.name}
                onChange={(e) => setNewModel({ ...newModel, name: e.target.value })}
                placeholder="e.g. Llama 3.1 70B"
              />
            </label>
            <label>
              Model ID *
              <input
                type="text"
                value={newModel.modelId}
                onChange={(e) => setNewModel({ ...newModel, modelId: e.target.value })}
                placeholder="e.g. meta/llama-3.1-70b-instruct"
              />
            </label>
          </div>
          <div className="custom-model-row">
            <label>
              Base URL
              <input
                type="text"
                value={newModel.baseUrl}
                onChange={(e) => setNewModel({ ...newModel, baseUrl: e.target.value })}
                placeholder="https://integrate.api.nvidia.com/v1"
              />
            </label>
            <label>
              API Key *
              <input
                type="password"
                value={newModel.apiKey}
                onChange={(e) => setNewModel({ ...newModel, apiKey: e.target.value })}
                placeholder="nvapi-... or sk-..."
              />
            </label>
          </div>
          <button className="add-model-btn" onClick={addCustomModel}>
            + Add Model
          </button>
        </div>

        {/* List of added custom models */}
        {customModels.length > 0 && (
          <div className="custom-models-list">
            <h4 style={{ fontSize: '0.9rem', color: 'var(--txt-muted)', marginBottom: '0.75rem' }}>
              Added Models ({customModels.length})
            </h4>
            {customModels.map(m => (
              <div key={m.id} className="custom-model-item">
                <div className="custom-model-item-info">
                  <span className="custom-model-item-name">{m.name}</span>
                  <span className="custom-model-item-id">{m.modelId}</span>
                </div>
                <button className="remove-model-btn" onClick={() => removeCustomModel(m.id)}>
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <header className="app-header">
        <h1 className="app-title">LLM Comparator</h1>
        <p className="app-subtitle">
          Compare AI models side by side and see which gives the best response.
        </p>
        <p className="model-count-badge">
          {5 + customModels.length} models active
        </p>
      </header>

      <section className="input-section">
        <textarea
          className="prompt-input"
          placeholder='Enter your prompt here... e.g. "Explain quantum computing in simple terms"'
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && e.ctrlKey) handleSubmit();
          }}
        />
        <div className="submit-btn-wrapper">
          <span style={{ fontSize: '0.8rem', color: 'var(--txt-dim)' }}>
            Ctrl + Enter to submit
          </span>
          <button
            className="submit-btn"
            onClick={handleSubmit}
            disabled={loading || !prompt.trim()}
          >
            {loading ? (
              <>
                <span className="spinner-ring" style={{ width: 16, height: 16, borderWidth: 2 }} />
                Comparing...
              </>
            ) : (
              '🚀 Compare Models'
            )}
          </button>
        </div>
      </section>

      {/* Loading State */}
      {loading && (
        <div className="loader-container">
          <div className="spinner-ring"></div>
          <p className="loader-text">Querying all {allModelNames.length} models simultaneously...</p>
          <div className="loader-models">
            {allModelNames.map((name, i) => (
              <span key={i} className="loader-chip">{name}</span>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {!loading && results.length > 0 && (
        <section className="results-section">
          <div className="results-header">
            <h2 className="results-title">
              <span>📊</span> Comparison Results
            </h2>
            <span className="results-meta">
              {results.length} models · {(totalTime / 1000).toFixed(1)}s max
            </span>
          </div>

          <div className="results-grid">
            <AnimatePresence>
              {results.map((result, idx) => {
                const isBest = idx === bestIndex && !result.error;
                const meta = getModelMeta(result.model, idx);
                const score = result.score || 0;

                return (
                  <motion.div
                    key={result.model}
                    className={`model-card ${isBest ? 'best-response' : ''}`}
                    style={{ '--card-accent': meta.color } as React.CSSProperties}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1, duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                  >
                    {isBest && (
                      <div className="best-badge">🏆 Best Response</div>
                    )}

                    {/* Header */}
                    <div className="card-header">
                      <div
                        className={`model-icon ${meta.iconClass}`}
                        style={meta.iconClass === 'custom' ? { background: `linear-gradient(135deg, ${meta.color}, ${meta.color}dd)` } : undefined}
                      >
                        {meta.icon}
                      </div>
                      <div className="model-info">
                        <h3 className="model-name">{result.model}</h3>
                        <span className="model-provider">{meta.provider}</span>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="meta-stats">
                      <div className="stat-chip">
                        <span className="stat-icon">⏱</span>
                        {(result.timeMs / 1000).toFixed(2)}s
                      </div>
                      <div className="stat-chip">
                        <span className="stat-icon">📝</span>
                        {result.error ? '0' : result.response.split(/\s+/).length} words
                      </div>
                    </div>

                    {/* Score Bar */}
                    <div className="score-section">
                      <div className="score-label">
                        <span className="score-text">Quality Score</span>
                        <span className="score-value">{score}/100</span>
                      </div>
                      <div className="score-bar-track">
                        <motion.div
                          className={`score-bar-fill ${isBest ? 'best-score' : ''}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${score}%` }}
                          transition={{ delay: idx * 0.1 + 0.3, duration: 0.8, ease: 'easeOut' }}
                        />
                      </div>
                    </div>

                    <div className="card-divider" />

                    {/* Response */}
                    <div className="response-wrapper">
                      {result.error ? (
                        <div className="error-text">
                          <span>⚠️</span>
                          <span>{result.error}</span>
                        </div>
                      ) : (
                        <div className="response-content">
                          {result.response}
                        </div>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="card-footer">
                      <span className="response-length">
                        {result.error ? '—' : `${result.response.length} chars`}
                      </span>
                      <button
                        className={`copy-btn ${copiedIdx === idx ? 'copied' : ''}`}
                        onClick={() => handleCopy(result.response, idx)}
                        disabled={!!result.error}
                      >
                        {copiedIdx === idx ? '✓ Copied' : '📋 Copy'}
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </section>
      )}

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

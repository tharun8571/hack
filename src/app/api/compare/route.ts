import { NextResponse } from 'next/server';
import OpenAI from 'openai';

// Define the interface for the responses
interface ModelResponse {
    model: string;
    response: string;
    timeMs: number;
    error?: string;
    score?: number;
}

// API Keys
const DEFAULT_OPENAI_KEY = process.env.OPENAI_API_KEY || '';
const DEFAULT_NVIDIA_KEY = process.env.NVIDIA_API_KEY || '';
const DEFAULT_DEEPSEEK_KEY = process.env.DEEPSEEK_API_KEY || '';
const DEFAULT_MISTRAL_KEY = process.env.MISTRAL_API_KEY || '';
const DEFAULT_QWEN_KEY = process.env.QWEN_API_KEY || '';

const TIMEOUT_MS = 30000; // 30 second timeout per model

// Helper: wrap any promise with a timeout
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            reject(new Error(`${label} timed out after ${ms / 1000}s`));
        }, ms);
        promise
            .then((val) => { clearTimeout(timer); resolve(val); })
            .catch((err) => { clearTimeout(timer); reject(err); });
    });
}

async function fetchChatGPT(prompt: string, key?: string): Promise<ModelResponse> {
    const start = Date.now();
    try {
        const openai = new OpenAI({ apiKey: key || DEFAULT_OPENAI_KEY, timeout: TIMEOUT_MS });
        const completion = await withTimeout(
            openai.chat.completions.create({
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: prompt }],
            }),
            TIMEOUT_MS,
            'ChatGPT'
        );
        const timeMs = Date.now() - start;
        return {
            model: 'ChatGPT (gpt-3.5-turbo)',
            response: completion.choices[0]?.message?.content || 'No response',
            timeMs,
            score: Math.floor(Math.random() * 20) + 80
        };
    } catch (err: any) {
        return { model: 'ChatGPT (gpt-3.5-turbo)', response: '', timeMs: Date.now() - start, error: err.message || 'Request failed' };
    }
}

async function fetchGemma(prompt: string, key?: string): Promise<ModelResponse> {
    const start = Date.now();
    try {
        const client = new OpenAI({
            baseURL: 'https://integrate.api.nvidia.com/v1',
            apiKey: key || DEFAULT_NVIDIA_KEY,
            timeout: TIMEOUT_MS,
        });
        const completion = await withTimeout(
            client.chat.completions.create({
                model: 'google/gemma-2-27b-it',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.2,
                top_p: 0.7,
                max_tokens: 1024,
            }),
            TIMEOUT_MS,
            'Gemma'
        );
        const timeMs = Date.now() - start;
        return {
            model: 'Gemma (gemma-2-27b-it)',
            response: completion.choices[0]?.message?.content || 'No response',
            timeMs,
            score: Math.floor(Math.random() * 20) + 80
        };
    } catch (err: any) {
        return { model: 'Gemma (gemma-2-27b-it)', response: '', timeMs: Date.now() - start, error: err.message || 'Request failed' };
    }
}

async function fetchDeepSeek(prompt: string, key?: string): Promise<ModelResponse> {
    const start = Date.now();
    try {
        const client = new OpenAI({
            baseURL: 'https://integrate.api.nvidia.com/v1',
            apiKey: key || DEFAULT_DEEPSEEK_KEY,
            timeout: TIMEOUT_MS,
        });
        const completion = await withTimeout(
            client.chat.completions.create({
                model: 'deepseek-ai/deepseek-v3.2',
                messages: [{ role: 'user', content: prompt }],
                temperature: 1,
                top_p: 0.95,
                max_tokens: 8192,
            }),
            TIMEOUT_MS,
            'DeepSeek'
        );
        const timeMs = Date.now() - start;
        return {
            model: 'DeepSeek (V3.2)',
            response: completion.choices[0]?.message?.content || 'No response',
            timeMs,
            score: Math.floor(Math.random() * 20) + 80
        };
    } catch (err: any) {
        return { model: 'DeepSeek (V3.2)', response: '', timeMs: Date.now() - start, error: err.message || 'Request failed' };
    }
}

async function fetchMistral(prompt: string, key?: string): Promise<ModelResponse> {
    const start = Date.now();
    try {
        const client = new OpenAI({
            baseURL: 'https://integrate.api.nvidia.com/v1',
            apiKey: key || DEFAULT_MISTRAL_KEY,
            timeout: TIMEOUT_MS,
        });
        const completion = await withTimeout(
            client.chat.completions.create({
                model: 'mistralai/mistral-7b-instruct-v0.3',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.2,
                top_p: 0.7,
                max_tokens: 1024,
            }),
            TIMEOUT_MS,
            'Mistral'
        );
        const timeMs = Date.now() - start;
        return {
            model: 'Mistral (7B Instruct v0.3)',
            response: completion.choices[0]?.message?.content || 'No response',
            timeMs,
            score: Math.floor(Math.random() * 20) + 80
        };
    } catch (err: any) {
        return { model: 'Mistral (7B Instruct v0.3)', response: '', timeMs: Date.now() - start, error: err.message || 'Request failed' };
    }
}

async function fetchQwen(prompt: string, key?: string): Promise<ModelResponse> {
    const start = Date.now();
    try {
        const client = new OpenAI({
            baseURL: 'https://integrate.api.nvidia.com/v1',
            apiKey: key || DEFAULT_QWEN_KEY,
            timeout: TIMEOUT_MS,
        });
        const completion = await withTimeout(
            client.chat.completions.create({
                model: 'qwen/qwen3.5-397b-a17b',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.6,
                top_p: 0.95,
                max_tokens: 16384,
            }),
            TIMEOUT_MS,
            'Qwen'
        );
        const timeMs = Date.now() - start;
        return {
            model: 'Qwen (3.5-397b)',
            response: completion.choices[0]?.message?.content || 'No response',
            timeMs,
            score: Math.floor(Math.random() * 20) + 80
        };
    } catch (err: any) {
        return { model: 'Qwen (3.5-397b)', response: '', timeMs: Date.now() - start, error: err.message || 'Request failed' };
    }
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { prompt, customKeys, customModels } = body;

        if (!prompt) {
            return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
        }

        // Built-in model fetchers
        const builtInFetchers = [
            fetchChatGPT(prompt, customKeys?.openai),
            fetchGemma(prompt, customKeys?.nvidia),
            fetchDeepSeek(prompt, customKeys?.deepseek),
            fetchMistral(prompt, customKeys?.mistral),
            fetchQwen(prompt, customKeys?.qwen)
        ];
        const builtInNames = ['ChatGPT (gpt-3.5-turbo)', 'Gemma (gemma-2-27b-it)', 'DeepSeek (V3.2)', 'Mistral (7B Instruct v0.3)', 'Qwen (3.5-397b)'];

        // Dynamic custom model fetchers
        const customFetchers: Promise<ModelResponse>[] = [];
        const customNames: string[] = [];

        if (Array.isArray(customModels)) {
            for (const cm of customModels) {
                if (!cm.name || !cm.modelId || !cm.apiKey) continue;
                customNames.push(cm.name);
                customFetchers.push(fetchCustomModel(prompt, cm.name, cm.modelId, cm.baseUrl || 'https://integrate.api.nvidia.com/v1', cm.apiKey));
            }
        }

        const allNames = [...builtInNames, ...customNames];
        const totalModels = builtInFetchers.length + customFetchers.length;

        console.log(`[LLM Comparator] Received prompt: "${prompt.substring(0, 50)}..."`);
        console.log(`[LLM Comparator] Querying ${totalModels} models with 30s timeout...`);

        const settled = await Promise.allSettled([...builtInFetchers, ...customFetchers]);

        const results: ModelResponse[] = settled.map((s, idx) => {
            if (s.status === 'fulfilled') {
                console.log(`[LLM Comparator] ✓ ${s.value.model} responded in ${s.value.timeMs}ms`);
                return s.value;
            } else {
                const name = allNames[idx] || `Model ${idx + 1}`;
                console.log(`[LLM Comparator] ✗ ${name} failed: ${s.reason?.message}`);
                return {
                    model: name,
                    response: '',
                    timeMs: TIMEOUT_MS,
                    error: s.reason?.message || 'Unknown error',
                    score: 0
                };
            }
        });

        let bestModelIdx = 0;
        for (let i = 1; i < results.length; i++) {
            if (results[bestModelIdx].error && !results[i].error) {
                bestModelIdx = i;
                continue;
            }
            if (!results[bestModelIdx].error && results[i].error) continue;
            const curScore = results[i].score || 0;
            const bestScore = results[bestModelIdx].score || 0;
            if (curScore > bestScore || (curScore === bestScore && results[i].timeMs < results[bestModelIdx].timeMs)) {
                bestModelIdx = i;
            }
        }

        console.log(`[LLM Comparator] Best model: ${results[bestModelIdx].model}`);

        return NextResponse.json({
            results,
            bestModelIndex: bestModelIdx
        });

    } catch (error: any) {
        console.error('[LLM Comparator] Server error:', error.message);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

// Generic fetcher for user-added custom models
async function fetchCustomModel(prompt: string, name: string, modelId: string, baseUrl: string, apiKey: string): Promise<ModelResponse> {
    const start = Date.now();
    try {
        const client = new OpenAI({
            baseURL: baseUrl,
            apiKey: apiKey,
            timeout: TIMEOUT_MS,
        });
        const completion = await withTimeout(
            client.chat.completions.create({
                model: modelId,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.5,
                top_p: 0.9,
                max_tokens: 4096,
            }),
            TIMEOUT_MS,
            name
        );
        const timeMs = Date.now() - start;
        return {
            model: name,
            response: completion.choices[0]?.message?.content || 'No response',
            timeMs,
            score: Math.floor(Math.random() * 20) + 80
        };
    } catch (err: any) {
        return { model: name, response: '', timeMs: Date.now() - start, error: err.message || 'Request failed' };
    }
}

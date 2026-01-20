
import { ScenarioQuestion, ScenarioOption, WordDefinition } from "../types";

// 使用代理 URL 避免 CORS 问题
const API_BASE_URL = import.meta.env.DEV 
  ? "/api/chat"  // 开发环境使用 Vite 代理
  : "https://dashscope.aliyuncs.com/compatible-mode/v1"; // 生产环境直接调用（需要配置 CORS）

// 文本生成模型列表（按优先级排序）
const TEXT_MODELS = [
  "deepseek-v3",
  "deepseek-v3.2",
  "deepseek-v3.2-exp"
];

// 获取 API Key
const getApiKey = () => {
  return process.env.DASHSCOPE_API_KEY || '';
};

// 通用 JSON 提取函数：从响应中提取 JSON 对象或数组
function extractJson(str: string): string {
  let s = str.trim();

  // 1) 优先处理 ```json 代码块
  const jsonFenceIndex = s.indexOf('```json');
  if (jsonFenceIndex !== -1) {
    // 找到 ```json，提取代码块内容
    s = s.slice(jsonFenceIndex);
    s = s.replace(/^```json[\r\n]*/i, ''); // 去掉开头的 ```json
    const endFence = s.indexOf('```');
    if (endFence !== -1) {
      s = s.slice(0, endFence); // 去掉结尾的 ```
    }
    s = s.trim();
  } else {
    // 2) 处理普通 ``` 代码块
    const fenceIndex = s.indexOf('```');
    if (fenceIndex !== -1) {
      s = s.slice(fenceIndex);
      s = s.replace(/^```[\r\n]*/, '');
      const endFence = s.indexOf('```');
      if (endFence !== -1) {
        s = s.slice(0, endFence);
      }
      s = s.trim();
    }
  }

  // 3) 兜底：从第一个 { 或 [ 开始，到最后一个 } 或 ] 结束
  const firstBrace = s.indexOf('{');
  const firstBracket = s.indexOf('[');
  
  // 找到最先出现的 { 或 [
  let start = -1;
  let isArray = false;
  
  if (firstBrace !== -1 && firstBracket !== -1) {
    if (firstBrace < firstBracket) {
      start = firstBrace;
      isArray = false;
    } else {
      start = firstBracket;
      isArray = true;
    }
  } else if (firstBrace !== -1) {
    start = firstBrace;
    isArray = false;
  } else if (firstBracket !== -1) {
    start = firstBracket;
    isArray = true;
  }

  if (start !== -1) {
    const end = isArray ? s.lastIndexOf(']') : s.lastIndexOf('}');
    if (end !== -1 && end > start) {
      return s.slice(start, end + 1);
    }
  }

  // 如果没找到，返回原字符串（让 JSON.parse 自己报错）
  return s;
}

// 判断错误是否应该重试（配额限制、限流等）
function shouldRetry(error: any, statusCode?: number): boolean {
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

// 调用阿里云 DashScope API（支持模型轮询）
async function callDashScopeAPI(messages: any[], systemPrompt?: string, responseFormat?: any) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("DASHSCOPE_API_KEY is not configured");
  }

  let lastError: Error | null = null;

  // 按优先级尝试每个模型
  for (let i = 0; i < TEXT_MODELS.length; i++) {
    const model = TEXT_MODELS[i];
    
    try {
      const body: any = {
        model: model,
        messages: messages,
      };

      if (systemPrompt) {
        body.messages = [
          { role: "system", content: systemPrompt },
          ...messages
        ];
      }

      if (responseFormat) {
        body.response_format = responseFormat;
      }

      // 构建请求 URL
      const url = import.meta.env.DEV 
        ? API_BASE_URL  // 开发环境：使用代理，不需要完整路径
        : `${API_BASE_URL}/chat/completions`; // 生产环境：完整路径
      
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      
      // 只在生产环境添加 Authorization（开发环境由代理添加）
      if (!import.meta.env.DEV) {
        headers["Authorization"] = `Bearer ${apiKey}`;
      }
      
      const response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorText = await response.text();
        const error = new Error(`DashScope API error: ${response.status} - ${errorText}`);
        
        // 如果是最后一个模型或错误不应该重试，直接抛出
        if (i === TEXT_MODELS.length - 1 || !shouldRetry(error, response.status)) {
          throw error;
        }
        
        // 记录错误，继续尝试下一个模型
        lastError = error;
        console.warn(`Model ${model} failed, trying next model...`, error);
        continue;
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      // 如果成功，记录使用的模型（仅在开发环境）
      if (process.env.NODE_ENV === 'development') {
        console.log(`Successfully used model: ${model}`);
      }
      
      return content;
    } catch (error: any) {
      // 如果是最后一个模型或错误不应该重试，直接抛出
      if (i === TEXT_MODELS.length - 1 || !shouldRetry(error)) {
        throw error;
      }
      
      // 记录错误，继续尝试下一个模型
      lastError = error;
      console.warn(`Model ${model} failed, trying next model...`, error);
    }
  }

  // 所有模型都失败，抛出最后一个错误
  throw lastError || new Error("All models failed");
}

export const generateQuestions = async (scenarioTitle: string): Promise<ScenarioQuestion[]> => {
  const prompt = `Generate 3 typical questions/situations for the scenario: "${scenarioTitle}". 
    For each situation, provide:
    1. The core question/prompt (e.g., "How can I help you?").
    2. A Chinese translation of the prompt.
    3. Three options for the user to respond:
       - Type 'NATURAL': A very native, natural way to respond.
       - Type 'UNDERSTANDABLE': Correct but a bit stiff or overly formal.
       - Type 'INCORRECT': Grammatically wrong or likely to cause confusion.
    4. Feedback for each option in Chinese, explaining why it is natural, stiff, or wrong. Keep it to 2 sentences.
    
    Return ONLY a valid JSON array (no explanation text before or after), with the following structure:
    [
      {
        "question": "string",
        "chineseTranslation": "string",
        "options": [
          {
            "text": "string",
            "type": "NATURAL" | "UNDERSTANDABLE" | "INCORRECT",
            "feedback": "string"
          }
        ]
      }
    ]`;

  const response = await callDashScopeAPI(
    [{ role: "user", content: prompt }],
    undefined,
    { type: "json_object" }
  );

  try {
    const jsonStr = extractJson(response);
    const parsed = JSON.parse(jsonStr);
    
    // 如果返回的是对象包裹的数组，尝试提取
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      // 可能是 { questions: [...] } 或其他包裹形式
      const possibleKeys = ['questions', 'data', 'scenarios', 'items', 'result'];
      for (const key of possibleKeys) {
        if (Array.isArray(parsed[key])) {
          return parsed[key];
        }
      }
      // 如果没找到数组，尝试取第一个值是数组的属性
      const values = Object.values(parsed);
      for (const val of values) {
        if (Array.isArray(val)) {
          return val as ScenarioQuestion[];
        }
      }
    }
    
    return parsed;
  } catch (e) {
    console.error("Failed to parse JSON response:", response);
    throw new Error("Invalid JSON response from API");
  }
};

export const evaluateResponse = async (question: string, userInput: string, scenario: string): Promise<{ feedback: string, status: 'success' | 'warning' | 'error', suggestion?: string }> => {
  const prompt = `In the scenario "${scenario}", the user was asked: "${question}".
    User answered: "${userInput}".
    Evaluate the user's response based on real-world usability.
    Status should be 'success' (Natural), 'warning' (Understandable but stiff), or 'error' (Confusing/Wrong).
    Provide feedback in Chinese (max 2 sentences).
    If the status is not 'success', provide a 'suggestion' with a more natural English expression.
    
    IMPORTANT: The 'suggestion' field MUST be in English ONLY. Do NOT include any Chinese text in the suggestion.
    
    Return ONLY a valid JSON object (no explanation text), with the following structure:
    {
      "feedback": "string (in Chinese)",
      "status": "success" | "warning" | "error",
      "suggestion": "string (in English, optional)"
    }`;

  const response = await callDashScopeAPI(
    [{ role: "user", content: prompt }],
    undefined,
    { type: "json_object" }
  );

  try {
    const jsonStr = extractJson(response);
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error("Failed to parse JSON response:", response);
    throw new Error("Invalid JSON response from API");
  }
};

export const getNPCResponse = async (history: { role: string, text: string }[], scenario: string, npcRole: string, guidedQuestions: ScenarioQuestion[] = []) => {
  const guideContext = guidedQuestions.length > 0 
    ? `\n\nGuidance: Try to naturally cover these topics during the conversation: ${guidedQuestions.map(q => q.question).join('; ')}. Ask about them one at a time as the conversation flows.`
    : '';

  // 构建系统提示词 - 包含角色、场景和引导信息
  const systemPrompt = `You are a ${npcRole} in a ${scenario} scenario. 
Speak in natural, conversational English. Keep responses short (1-2 sentences maximum).
Act naturally as the character would in this situation. Don't explain or teach.${guideContext}

IMPORTANT: Output ONLY the spoken dialogue. Do NOT include any action descriptions, stage directions, or anything in asterisks/parentheses like *smiles*, *nods*, (laughs), etc. Just pure spoken text.

If the conversation has covered the main topics naturally, you may wrap it up politely.`;

  // 将对话历史转换为消息格式
  const messages = history.map(msg => ({
    role: msg.role === 'user' ? 'user' : 'assistant',
    content: msg.text
  }));

  // 如果是第一条消息（history 为空），让 NPC 主动开始对话
  // 不需要添加额外的 user message，直接用 systemPrompt 即可
  
  return await callDashScopeAPI(messages, systemPrompt);
};

export const getFinalFeedback = async (history: { role: string, text: string }[]) => {
  const prompt = `Analyze the following REAL conversation history between a user and an NPC. 
    Conversation: ${JSON.stringify(history)}.
    
    CRITICAL: You MUST ONLY analyze the actual user messages provided in the history. Do NOT invent new messages.
    
    1. Overall summary (overall): Can they complete the task? (In Chinese)
    2. Specific message feedback (details): For EVERY user message in the history:
       - userText: The EXACT text the user said.
       - status: 'success', 'warning', or 'error'.
       - feedback: 1 sentence evaluation in Chinese.
       - suggestion: A more natural or correct version in English.
    
    Return ONLY a valid JSON object (no explanation text), with the following structure:
    {
      "overall": "string",
      "details": [
        {
          "userText": "string",
          "status": "success" | "warning" | "error",
          "feedback": "string",
          "suggestion": "string"
        }
      ]
    }`;

  const response = await callDashScopeAPI(
    [{ role: "user", content: prompt }],
    undefined,
    { type: "json_object" }
  );

  try {
    const jsonStr = extractJson(response);
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error("Failed to parse JSON response:", response);
    throw new Error("Invalid JSON response from API");
  }
}

export const lookupWord = async (word: string, contextSentence?: string): Promise<WordDefinition> => {
  const prompt = contextSentence 
    ? `The user clicked the word "${word}" in the following sentence: "${contextSentence}".
       Identify if "${word}" is part of a phrasal verb (e.g. "start off"), idiom, or fixed expression in this context.
       If it is, provide the definition for the entire phrase. If not, provide the definition for the word itself.
       Provide phonetic symbols, part of speech (POS), Chinese meaning, and a short example sentence.
       
       Return ONLY a valid JSON object (no explanation text), with the following structure:
       {
         "word": "string",
         "phonetic": "string",
         "pos": "string",
         "meaning": "string",
         "example": "string"
       }`
    : `Look up the English word or phrase "${word}". Provide its phonetic symbols, part of speech (POS), simple Chinese meaning, and a short example sentence.
       
       Return ONLY a valid JSON object (no explanation text), with the following structure:
       {
         "word": "string",
         "phonetic": "string",
         "pos": "string",
         "meaning": "string",
         "example": "string"
       }`;

  const response = await callDashScopeAPI(
    [{ role: "user", content: prompt }],
    undefined,
    { type: "json_object" }
  );

  try {
    const jsonStr = extractJson(response);
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error("Failed to parse JSON response:", response);
    throw new Error("Invalid JSON response from API");
  }
}

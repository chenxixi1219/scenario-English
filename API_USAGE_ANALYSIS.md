# API 调用分析文档

本文档列出了项目中所有 API 调用的位置和使用的服务。

## 当前使用的服务

### 1. 阿里云 DashScope API
- **API URL**: `https://dashscope.aliyuncs.com/compatible-mode/v1`
- **调用方式**: 使用 `fetch` 直接调用（兼容 OpenAI 格式）
- **环境变量**: `DASHSCOPE_API_KEY` (在 `.env.local` 中配置)
- **文本生成模型**: 支持多模型轮询（按优先级）
  - 优先级1: `deepseek-v3`
  - 优先级2: `deepseek-v3.2`
  - 优先级3: `deepseek-v3.2-exp`
- **文本转语音模型**: 支持多模型轮询（按优先级）
  - 优先级1: `qwen3-tts-flash-realtime`
  - 优先级2: `qwen3-tts-flash-realtime-2025-11-27`
  - 优先级3: `qwen3-tts-flash-realtime-2025-09-18`
- **TTS 音色**: `Jennifer`

---

## API 调用位置汇总

### 一、文本生成服务 (`services/geminiService.ts`)

#### 1. `generateQuestions` - 生成场景问题
- **模型**: 多模型轮询（deepseek-v3 → deepseek-v3.2 → deepseek-v3.2-exp）
- **功能**: 根据场景标题生成3个典型问题/情境
- **调用位置**:
  - `App.tsx:82` - 在 `startScenario` 函数中调用

#### 2. `evaluateResponse` - 评估用户回答
- **模型**: 多模型轮询（deepseek-v3 → deepseek-v3.2 → deepseek-v3.2-exp）
- **功能**: 评估用户回答的质量（success/warning/error）
- **调用位置**:
  - `views/Step2.tsx:90` - 在 `handleSubmit` 函数中
  - `views/Step2.tsx:104` - 在 `handleTimeoutChoice` 函数中

#### 3. `getNPCResponse` - 获取NPC对话回复
- **模型**: 多模型轮询（deepseek-v3 → deepseek-v3.2 → deepseek-v3.2-exp）
- **功能**: 根据对话历史生成NPC的回复
- **调用位置**:
  - `views/Step3.tsx:61` - 初始化对话时
  - `views/Step3.tsx:108` - 用户发送消息后

#### 4. `getFinalFeedback` - 获取最终反馈分析
- **模型**: 多模型轮询（deepseek-v3 → deepseek-v3.2 → deepseek-v3.2-exp）
- **功能**: 分析完整对话历史，提供整体评价和每条消息的反馈
- **调用位置**:
  - `views/Summary.tsx:61` - 在 `fetchFeedback` 函数中

#### 5. `lookupWord` - 查找单词定义
- **模型**: 多模型轮询（deepseek-v3 → deepseek-v3.2 → deepseek-v3.2-exp）
- **功能**: 查找单词或短语的定义、音标、词性、中文意思和例句
- **调用位置**:
  - `components/WordLookup.tsx:28` - 在 `handleWordClick` 函数中

---

### 二、文本转语音服务 (`services/ttsService.ts`)

#### 1. `preloadSpeech` - 预加载语音
- **模型**: 多模型轮询（qwen3-tts-flash-realtime → qwen3-tts-flash-realtime-2025-11-27 → qwen3-tts-flash-realtime-2025-09-18）
- **音色**: `Jennifer`
- **功能**: 预加载文本的语音，缓存到内存中
- **调用位置**:
  - `App.tsx:84` - 在 `startScenario` 函数中，为所有问题预加载语音

#### 2. `speak` - 播放语音
- **功能**: 播放文本的语音（如果未缓存则先预加载）
- **调用位置**:
  - `views/Step1.tsx` - 播放问题语音
  - `views/Step2.tsx:38` - 播放问题语音
  - `views/Step2.tsx:135` - 点击重播按钮时
  - `views/Step3.tsx:63` - 播放NPC初始消息
  - `views/Step3.tsx:115` - 播放NPC回复
  - `views/Step3.tsx:155` - 点击重读按钮时
  - `components/WordLookup.tsx:31` - 播放单词发音
  - `components/WordLookup.tsx:81` - 点击播放按钮时

---

### 三、语音识别服务（浏览器原生 API）

#### 说明
项目使用浏览器的 **Web Speech API** (`SpeechRecognition`) 进行语音识别，这是客户端功能，不需要服务器端 API。

- **使用位置**:
  - `views/Step2.tsx:44-59` - 在限时挑战中支持语音输入
  - `views/Step3.tsx:24-56` - 在对话练习中支持语音输入

---

## 环境变量配置

在项目根目录创建 `.env.local` 文件：

```env
DASHSCOPE_API_KEY=sk-4c924ffbadce4e86984155c578f8cfbb
```

---

## API 调用统计

| 服务类型 | 函数数量 | 调用位置数量 | 模型/服务 |
|---------|---------|-------------|----------|
| 文本生成 | 5 | 7 | 多模型轮询（deepseek-v3 → deepseek-v3.2 → deepseek-v3.2-exp） |
| 文本转语音 | 2 | 8+ | 多模型轮询（qwen3-tts-flash-realtime → qwen3-tts-flash-realtime-2025-11-27 → qwen3-tts-flash-realtime-2025-09-18） |
| 语音识别 | - | 2 | 浏览器 Web Speech API |

---

## 技术实现细节

### 文本生成 API
- **端点**: `POST /chat/completions`
- **格式**: 兼容 OpenAI Chat Completions API
- **JSON 模式**: 使用 `response_format: { type: "json_object" }` 确保返回 JSON 格式
- **模型轮询策略**: 
  - 按优先级顺序尝试：deepseek-v3 → deepseek-v3.2 → deepseek-v3.2-exp
  - 当遇到配额限制（429）、服务不可用（503）等可重试错误时，自动切换到下一个模型
  - 所有模型都失败时才抛出错误

### 文本转语音 API
- **端点**: `POST /audio/speech`
- **格式**: 兼容 OpenAI Audio Speech API
- **音频格式**: PCM, 24kHz, 单声道
- **响应**: ArrayBuffer，使用 Web Audio API 解码
- **模型轮询策略**:
  - 按优先级顺序尝试：qwen3-tts-flash-realtime → qwen3-tts-flash-realtime-2025-11-27 → qwen3-tts-flash-realtime-2025-09-18
  - 当遇到配额限制（429）、服务不可用（503）等可重试错误时，自动切换到下一个模型
  - 所有模型都失败时才抛出错误

### 错误处理
- 所有 API 调用都包含错误处理逻辑
- **智能重试机制**: 自动识别可重试错误（429限流、503服务不可用、配额限制等）
- **模型轮询**: 主模型失败时自动尝试备用模型，提高服务可用性
- TTS 配额超限时会优雅降级（跳过音频但不影响功能）
- JSON 解析失败时会尝试清理代码块格式
- 开发环境下会记录使用的模型，便于调试

---

## 注意事项

1. **环境变量**: 确保 `.env.local` 文件中的 `DASHSCOPE_API_KEY` 正确配置
2. **响应格式**: 
   - 文本生成 API 返回 JSON 格式，支持代码块格式的自动清理
   - TTS API 返回 PCM 格式的音频数据
3. **错误处理**: 所有 API 调用都包含完善的错误处理，确保用户体验
4. **模型轮询**: 
   - 系统会自动在多个模型间轮询，提高服务可用性
   - 只有在遇到配额限制、限流等可重试错误时才会切换模型
   - 其他类型的错误（如参数错误）不会触发模型切换
5. **音频格式**: TTS 服务返回 PCM 格式，使用 Web Audio API 的 `decodeAudioData` 方法解码
6. **语音识别**: 使用浏览器原生 API，需要用户授权麦克风权限
7. **开发调试**: 在开发环境下，控制台会输出实际使用的模型名称，便于调试和监控

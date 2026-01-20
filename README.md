<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/19pvp5PBCrBLoWkKcOm-TJQc0KVpcE0XD

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `DASHSCOPE_API_KEY` in `.env.local` to your Alibaba Cloud DashScope API key:
   ```env
   DASHSCOPE_API_KEY=sk-4c924ffbadce4e86984155c578f8cfbb
   ```
3. Run the app:
   `npm run dev`

## API 配置

本项目使用阿里云 DashScope API：
- **文本生成模型**: `deepseek-v3`
- **文本转语音模型**: `qwen3-tts-flash-realtime`
- **TTS 音色**: `Jennifer`
- **API URL**: `https://dashscope.aliyuncs.com/compatible-mode/v1`

## 语音识别

项目使用浏览器的 Web Speech API 进行语音识别（语音转文本），这是客户端功能，无需配置。

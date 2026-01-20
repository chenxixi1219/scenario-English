import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    const apiKey = env.DASHSCOPE_API_KEY;
    
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
        proxy: {
          // 代理 TTS API 请求，使用阿里云原生端点
          '/api/tts': {
            target: 'https://dashscope.aliyuncs.com/api/v1/services/audio/tts',
            changeOrigin: true,
            secure: true,
            rewrite: () => '',
            configure: (proxy, _options) => {
              proxy.on('proxyReq', (proxyReq, _req, _res) => {
                // 添加 API Key 到请求头
                if (apiKey) {
                  proxyReq.setHeader('Authorization', `Bearer ${apiKey}`);
                }
                proxyReq.setHeader('Content-Type', 'application/json');
              });
            },
          },
          // 代理文本生成 API 请求（兼容模式）
          '/api/chat': {
            target: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
            changeOrigin: true,
            secure: true,
            rewrite: () => '',
            configure: (proxy, _options) => {
              proxy.on('proxyReq', (proxyReq, _req, _res) => {
                if (apiKey) {
                  proxyReq.setHeader('Authorization', `Bearer ${apiKey}`);
                }
                proxyReq.setHeader('Content-Type', 'application/json');
              });
            },
          },
        },
      },
      plugins: [react()],
      define: {
        'process.env.DASHSCOPE_API_KEY': JSON.stringify(apiKey),
        'process.env.API_KEY': JSON.stringify(apiKey), // 保持向后兼容
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});

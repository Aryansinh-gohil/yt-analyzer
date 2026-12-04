import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  let proxyTarget = 'http://localhost:5000';

  if (env.VITE_API_BASE_URL && /^https?:\/\//i.test(env.VITE_API_BASE_URL)) {
    try {
      proxyTarget = new URL(env.VITE_API_BASE_URL).origin;
    } catch {
      // fallback to default local target
    }
  }

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});

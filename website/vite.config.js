import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'rewrite-portal-routes',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const url = (req.url || '').split('?')[0];
          if (url === '/reset-password' || url === '/email-verified') {
            req.url = '/index.html' + (req.url.includes('?') ? '?' + req.url.split('?')[1] : '');
          } else if (['/client', '/dashboard', '/portal', '/portal.html', '/kiosk', '/employee', '/admin'].includes(url)) {
            // dashboard.html owns every authenticated role workspace. Keeping
            // the semantic URL lets js/app.js enforce the required role.
            req.url = '/dashboard.html' + (req.url.includes('?') ? '?' + req.url.split('?')[1] : '');
          }
          next();
        });
      }
    }
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    host: true,
    proxy: { '/api': 'http://127.0.0.1:3001' }
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      input: { main: path.resolve(__dirname, 'index.html'), new: path.resolve(__dirname, 'new.html'), dashboard: path.resolve(__dirname, 'dashboard.html'), portal: path.resolve(__dirname, 'portal.html') },
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-icons': ['lucide-react'],
        }
      }
    }
  }
})

/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages(프로젝트 페이지)는 https://<아이디>.github.io/<저장소>/ 아래에서 열린다.
// 배포 워크플로가 BASE_PATH=/<저장소>/ 를 넣어 준다. 로컬 개발은 '/'.
const base = process.env.BASE_PATH || '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: '운동 노트',
        short_name: '운동 노트',
        description: '적으면 정리되고, 다음에 뭘 할지 알려주는 운동 노트',
        lang: 'ko',
        // manifest 기준 상대 경로라서 base가 바뀌어도 그대로 맞는다
        id: '.',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        background_color: '#121316',
        theme_color: '#121316',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
  },
})

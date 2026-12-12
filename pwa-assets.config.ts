import { defineConfig, minimalPreset } from '@vite-pwa/assets-generator/config'

export default defineConfig({
  preset: {
    ...minimalPreset,
    maskable: {
      sizes: [512],
      padding: 0.3,
      resizeOptions: { fit: 'contain', background: '#F0F3FF' },
    },
    apple: {
      sizes: [180],
      padding: 0.3,
      resizeOptions: { fit: 'contain', background: '#F0F3FF' },
    },
  },
  images: ['public/favicon.svg'],
})

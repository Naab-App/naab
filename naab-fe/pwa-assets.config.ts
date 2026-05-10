import {
  defineConfig,
  minimal2023Preset
} from '@vite-pwa/assets-generator/config';

export default defineConfig({
  headLinkOptions: {
    preset: '2023'
  },
  preset: {
    ...minimal2023Preset,
    transparent: {
      ...minimal2023Preset.transparent,
      sizes: [32, 48, 64, 192, 512],
      favicons: [[48, 'favicon.ico']]
    },
    assetName(type, size) {
      if (type === 'transparent') {
        if (size.width === 32) {
          return 'favicon-32x32.png';
        }

        if (size.width === 48) {
          return 'favicon-48x48.png';
        }

        return `pwa-${size.width}x${size.height}.png`;
      }

      if (type === 'maskable') {
        return `maskable-icon-${size.width}x${size.height}.png`;
      }

      return 'apple-touch-icon.png';
    }
  },
  images: ['public/favicon.svg']
});

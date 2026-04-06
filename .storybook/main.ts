import type { StorybookConfig } from '@storybook/nextjs-vite';

const config: StorybookConfig = {
  "stories": [
    "../stories/**/*.mdx",
    "../stories/**/*.stories.@(js|jsx|mjs|ts|tsx)"
  ],
  "addons": [
    "@chromatic-com/storybook",
    "@storybook/addon-vitest",
    "@storybook/addon-a11y",
    "@storybook/addon-docs",
    "@storybook/addon-onboarding"
  ],
  "framework": "@storybook/nextjs-vite",
  "staticDirs": [
    "../public"
  ],
  async viteFinal(userConfig) {
    const dedupe = [
      ...new Set([
        ...(userConfig.resolve?.dedupe ?? []),
        '@emotion/react',
        '@emotion/styled',
        'react',
        'react-dom',
      ]),
    ];
    const include = [
      ...new Set([
        ...(userConfig.optimizeDeps?.include ?? []),
        '@emotion/react',
        '@emotion/styled',
        '@emotion/cache',
        '@mui/material',
        '@mui/material/styles',
        '@mui/system',
      ]),
    ];
    return {
      ...userConfig,
      resolve: { ...userConfig.resolve, dedupe },
      optimizeDeps: { ...userConfig.optimizeDeps, include },
    };
  },
};
export default config;
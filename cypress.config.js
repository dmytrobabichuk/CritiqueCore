import { defineConfig } from 'cypress';
import registerCoverage from '@cypress/code-coverage/task';
import componentCoverage from './cypress/componentCoverage.js';

export default defineConfig({
  viewportWidth: 1280,
  viewportHeight: 900,
  video: false,
  expose: { codeCoverage: { checkCoverage: true } },
  component: {
    devServer: {
      framework: 'react',
      bundler: 'vite',
      viteConfig: { plugins: [componentCoverage()] },
    },
    specPattern: 'cypress/component/**/*.cy.{js,jsx}',
    supportFile: 'cypress/support/component.jsx',
    setupNodeEvents(on, config) {
      registerCoverage(on, config);
      return config;
    },
  },
  e2e: {
    baseUrl: 'http://127.0.0.1:5173',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: false,
  },
});

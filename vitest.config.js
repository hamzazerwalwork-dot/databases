import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: [
        'Week1/scripts/**/*.js',
        'Week2/scripts/**/*.js',
        'Week2/optional advanced SQL/**/*.js',
        'Week2/QA-session-content/migrations/**/*.js',
        'Week2/QA-session-content/seeds/**/*.js',
        'Week3/scripts/**/*.js',
        'Week3/homework/mongodb/**/*.js',
      ],
    },
  },
});

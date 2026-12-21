import { defineConfig } from "vitest/config";

// css.include: tests/theme.test.ts reads src/styles.css as text (`?raw`), and
// Vitest otherwise replaces every CSS import with an empty module.
export default defineConfig({ test: { environment: "jsdom", css: { include: [/src[\\/]styles\.css/] } } });

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// A relative base lets the build run from any folder, such as GitHub Pages.
export default defineConfig({ base: './', plugins: [react()] });

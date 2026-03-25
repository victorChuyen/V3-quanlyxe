import { defineConfig } from 'vite';
import { builtinModules } from 'module';

// Vite config for Electron preload script
export default defineConfig({
    build: {
        outDir: 'dist-electron',
        lib: {
            entry: 'electron/preload.ts',
            formats: ['cjs'],
            fileName: () => 'preload.js',
        },
        rollupOptions: {
            external: [
                'electron',
                ...builtinModules,
                ...builtinModules.map(m => `node:${m}`),
            ],
        },
        emptyOutDir: false, // Don't clear dist-electron (main.js already there)
        minify: false,
        sourcemap: false,
    },
});

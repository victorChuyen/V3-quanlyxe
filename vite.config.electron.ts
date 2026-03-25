import { defineConfig } from 'vite';
import { builtinModules } from 'module';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Vite config for Electron main process
export default defineConfig({
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
    plugins: [
        {
            name: 'copy-schema',
            closeBundle() {
                try {
                    const projectRoot = process.cwd();
                    const src = path.join(projectRoot, 'electron', 'database', 'schema.sql');
                    const destDir = path.join(projectRoot, 'dist-electron');
                    const dest = path.join(destDir, 'schema.sql');

                    // Ensure destination directory exists
                    if (!fs.existsSync(destDir)) {
                        fs.mkdirSync(destDir, { recursive: true });
                    }

                    if (fs.existsSync(src)) {
                        fs.copyFileSync(src, dest);
                        console.log('[Vite] Copied schema.sql to dist-electron');
                    } else {
                        console.error('[Vite] Source schema.sql not found at:', src);
                    }
                } catch (err) {
                    console.error('[Vite] Error copying schema.sql:', err);
                }
            }
        }
    ],
    build: {
        outDir: 'dist-electron',
        lib: {
            entry: 'electron/main.ts',
            formats: ['cjs'],
            fileName: () => 'main.cjs',
        },
        rollupOptions: {
            external: [
                'electron',
                'better-sqlite3',
                'express',
                'cors',
                'body-parser',
                ...builtinModules,
                ...builtinModules.map(m => `node:${m}`),
            ],
        },
        emptyOutDir: true,
        minify: false,
        sourcemap: false,
    },
});

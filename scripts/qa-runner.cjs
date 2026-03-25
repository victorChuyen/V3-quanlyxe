/**
 * QA Runner - Runs all QA & seed scripts using Electron's Node runtime
 * Usage: npx electron scripts/qa-runner.cjs [command]
 * Commands: seed, qa-full, qa-all, simulation, all
 */

const { execSync } = require('child_process');
const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.resolve(__dirname, '../offline-db/data.sqlite');
const args = process.argv.slice(2);
const command = args[0] || 'all';

// Check if running in Electron
const isElectron = process.versions.electron !== undefined;
if (!isElectron) {
    console.error('❌ Must run with: npx electron scripts/qa-runner.cjs');
    process.exit(1);
}

function runScript(scriptPath) {
    const fullPath = path.resolve(__dirname, scriptPath);
    console.log(`\n${'='.repeat(60)}`);
    console.log(`▶ Running: ${scriptPath}`);
    console.log('='.repeat(60));

    try {
        // Use dynamic import for ESM scripts
        return import(`file:///${fullPath.replace(/\\/g, '/')}`);
    } catch (err) {
        console.error(`❌ Failed to run ${scriptPath}:`, err.message);
        throw err;
    }
}

async function main() {
    console.log('╔══════════════════════════════════════════════════════════╗');
    console.log('║        SAVACO LOGISTICS - QA RUNNER                     ║');
    console.log(`║        Command: ${command.padEnd(40)}║`);
    console.log('╚══════════════════════════════════════════════════════════╝');

    try {
        if (command === 'seed' || command === 'all') {
            await runScript('db-seed.js');
            console.log('\n⏳ Waiting 1s...');
            await new Promise(r => setTimeout(r, 1000));
        }

        if (command === 'qa-full' || command === 'all') {
            await runScript('qa-logic-full.js');
        }

        if (command === 'simulation' || command === 'all') {
            await runScript('qa-simulation.js');
        }

        if (command === 'qa-all' || command === 'all') {
            const qaScripts = [
                'qa-dashboard.js',
                'qa-vehicles.js',
                'qa-drivers.js',
                'qa-routes.js',
                'qa-customers.js',
                'qa-trips.js',
                'qa-expenses.js',
                'qa-maintenance.js',
                'qa-dispatch.js',
                'qa-logic.js',
            ];

            for (const script of qaScripts) {
                try {
                    await runScript(script);
                } catch (err) {
                    console.error(`⚠ ${script} failed, continuing...`);
                }
            }
        }

        console.log('\n╔══════════════════════════════════════════════════════════╗');
        console.log('║           ✅ QA RUNNER COMPLETE                         ║');
        console.log('╚══════════════════════════════════════════════════════════╝');

    } catch (err) {
        console.error('\n🔴 QA RUNNER FAILED:', err.message);
        process.exit(1);
    }

    process.exit(0);
}

main();

/**
 * ================================================
 * SECURECODE AI - STATIC FILE SERVER
 * ================================================
 * Serves the frontend HTML/CSS/JS on port 5000.
 * All API calls are handled by the Python FastAPI
 * backend running on port 8000.
 * ================================================
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const app = express();
const DEFAULT_PORT = Number(process.env.PORT) || 5000;
const MAX_PORT_RETRIES = 10;

// Security headers
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));

// CORS
app.use(cors({ origin: '*', optionsSuccessStatus: 200 }));

// Serve static assets
app.use('/assets', express.static(path.join(__dirname, '../assets')));

// Serve HTML files from project root
app.use(express.static(path.join(__dirname, '../'), { index: 'index.html' }));

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'success', message: 'Static file server running', port: PORT });
});

// Default fallback to index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../index.html'));
});

function startServer(port, retriesLeft = MAX_PORT_RETRIES) {
    const server = app.listen(port, () => {
        console.log('================================================');
        console.log('  SecureCode AI - Static File Server');
        console.log('================================================');
        console.log(`  Frontend : http://localhost:${port}`);
        console.log(`  API      : http://localhost:8000`);
        console.log(`  API Docs : http://localhost:8000/docs`);
        console.log('================================================');
    });

    server.on('error', (error) => {
        if (error.code === 'EADDRINUSE' && retriesLeft > 0) {
            const fallbackPort = port + 1;
            console.warn(`Port ${port} is in use. Retrying on ${fallbackPort}...`);
            startServer(fallbackPort, retriesLeft - 1);
            return;
        }

        console.error('Failed to start static server:', error.message);
        process.exit(1);
    });
}

startServer(DEFAULT_PORT);

module.exports = app;

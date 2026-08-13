const path = require('path');
const express = require('express');
const gamesRouter = require('./routes/games');

const app = express();
const PORT = process.env.PORT || 3000;
app.disable('x-powered-by');
app.use(express.json({ limit: '5mb' }));
app.use('/api/games', gamesRouter);
app.use(express.static(path.join(__dirname, '..', 'public')));
app.get('/api/health', (_req, res) => res.json({ ok: true, app: 'Game Backlog Manager Ultimate' }));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));
app.listen(PORT, () => console.log(`\n🎮 Game Backlog Manager\n➡ http://localhost:${PORT}\n`));

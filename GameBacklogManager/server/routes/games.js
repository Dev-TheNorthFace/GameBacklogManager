const express = require('express');
const db = require('../database');

const router = express.Router();
const allowedStatuses = ['Backlog', 'En cours', 'Terminé', '100 %', 'En pause', 'Abandonné'];

function int(value, min = 0, max = Number.MAX_SAFE_INTEGER, fallback = 0) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}
function num(value, min = 0, max = Number.MAX_SAFE_INTEGER, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}
function text(value, max = 1000) {
  return String(value ?? '').trim().slice(0, max);
}
function normalizeGame(body = {}) {
  const rating = body.rating === '' || body.rating == null ? null : num(body.rating, 0, 10, 0);
  return {
    title: text(body.title, 120),
    platform: text(body.platform, 60),
    status: allowedStatuses.includes(body.status) ? body.status : 'Backlog',
    hours_played: num(body.hours_played, 0, 999999, 0),
    completion_percent: int(body.completion_percent, 0, 100, 0),
    trophies_earned: int(body.trophies_earned, 0, 99999, 0),
    trophies_total: int(body.trophies_total, 0, 99999, 0),
    rating,
    priority: int(body.priority, 1, 5, 3),
    favorite: body.favorite ? 1 : 0,
    wishlist: body.wishlist ? 1 : 0,
    genre: text(body.genre, 80),
    developer: text(body.developer, 120),
    release_year: body.release_year === '' || body.release_year == null ? null : int(body.release_year, 1950, 2200, null),
    tags: text(body.tags, 300),
    notes: text(body.notes, 3000),
    cover_url: text(body.cover_url, 1000),
    started_at: text(body.started_at, 10),
    completed_at: text(body.completed_at, 10)
  };
}
function validate(game) {
  if (!game.title || !game.platform) return 'Le titre et la plateforme sont obligatoires.';
  if (game.trophies_total > 0 && game.trophies_earned > game.trophies_total) return 'Les trophées obtenus ne peuvent pas dépasser le total.';
  return null;
}

router.get('/meta', (_req, res) => {
  const platforms = db.prepare('SELECT DISTINCT platform FROM games WHERE platform <> "" ORDER BY platform COLLATE NOCASE').all().map(r => r.platform);
  const genres = db.prepare('SELECT DISTINCT genre FROM games WHERE genre <> "" ORDER BY genre COLLATE NOCASE').all().map(r => r.genre);
  res.json({ statuses: allowedStatuses, platforms, genres });
});

router.get('/stats', (_req, res) => {
  const base = db.prepare(`SELECT COUNT(*) total,
    COALESCE(SUM(hours_played),0) hours,
    COALESCE(SUM(trophies_earned),0) trophies_earned,
    COALESCE(SUM(trophies_total),0) trophies_total,
    COALESCE(AVG(CASE WHEN rating IS NOT NULL THEN rating END),0) avg_rating,
    COALESCE(SUM(favorite),0) favorites,
    COALESCE(SUM(wishlist),0) wishlist
    FROM games`).get();
  const byStatus = db.prepare('SELECT status, COUNT(*) count FROM games GROUP BY status ORDER BY count DESC').all();
  const byPlatform = db.prepare('SELECT platform, COUNT(*) count FROM games GROUP BY platform ORDER BY count DESC LIMIT 8').all();
  const byGenre = db.prepare('SELECT genre, COUNT(*) count FROM games WHERE genre <> "" GROUP BY genre ORDER BY count DESC LIMIT 8').all();
  const completed = db.prepare(`SELECT COUNT(*) count FROM games WHERE status IN ('Terminé','100 %')`).get().count;
  const backlog = db.prepare(`SELECT COUNT(*) count FROM games WHERE status='Backlog'`).get().count;
  const completion = base.total ? Math.round((completed / base.total) * 100) : 0;
  res.json({ ...base, completed, backlog, completion, byStatus, byPlatform, byGenre });
});

router.get('/export', (_req, res) => {
  const games = db.prepare('SELECT * FROM games ORDER BY id').all();
  res.setHeader('Content-Disposition', 'attachment; filename="game-backlog-backup.json"');
  res.json({ app: 'Game Backlog Manager Ultimate', version: 2, exported_at: new Date().toISOString(), games });
});

router.post('/import', (req, res) => {
  const rawGames = Array.isArray(req.body) ? req.body : req.body?.games;
  if (!Array.isArray(rawGames)) return res.status(400).json({ error: 'Fichier de sauvegarde invalide.' });
  const insert = db.prepare(`INSERT INTO games
    (title,platform,status,hours_played,completion_percent,trophies_earned,trophies_total,rating,priority,favorite,wishlist,genre,developer,release_year,tags,notes,cover_url,started_at,completed_at)
    VALUES (@title,@platform,@status,@hours_played,@completion_percent,@trophies_earned,@trophies_total,@rating,@priority,@favorite,@wishlist,@genre,@developer,@release_year,@tags,@notes,@cover_url,@started_at,@completed_at)`);
  const tx = db.transaction((items) => {
    let count = 0;
    for (const raw of items.slice(0, 10000)) {
      const game = normalizeGame(raw);
      if (!validate(game)) { insert.run(game); count++; }
    }
    return count;
  });
  const count = tx(rawGames);
  res.json({ imported: count });
});

router.delete('/all', (_req, res) => {
  const info = db.prepare('DELETE FROM games').run();
  res.json({ deleted: info.changes });
});

router.get('/', (req, res) => {
  const { search = '', platform = '', status = '', genre = '', favorite = '', wishlist = '', sort = 'updated_desc' } = req.query;
  const where = [];
  const params = {};
  if (search) { where.push('(title LIKE @search OR developer LIKE @search OR genre LIKE @search OR tags LIKE @search OR notes LIKE @search)'); params.search = `%${search}%`; }
  if (platform) { where.push('platform=@platform'); params.platform = platform; }
  if (status) { where.push('status=@status'); params.status = status; }
  if (genre) { where.push('genre=@genre'); params.genre = genre; }
  if (favorite === '1') where.push('favorite=1');
  if (wishlist === '1') where.push('wishlist=1');
  const sorts = {
    updated_desc: 'updated_at DESC, id DESC', title_asc: 'title COLLATE NOCASE ASC', rating_desc: 'rating IS NULL, rating DESC',
    hours_desc: 'hours_played DESC', priority_desc: 'priority DESC, updated_at DESC', progress_desc: 'completion_percent DESC', year_desc: 'release_year IS NULL, release_year DESC'
  };
  const order = sorts[sort] || sorts.updated_desc;
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  res.json(db.prepare(`SELECT * FROM games ${clause} ORDER BY ${order}`).all(params));
});

router.get('/:id', (req, res) => {
  const game = db.prepare('SELECT * FROM games WHERE id=?').get(req.params.id);
  if (!game) return res.status(404).json({ error: 'Jeu introuvable.' });
  res.json(game);
});

router.post('/', (req, res) => {
  const game = normalizeGame(req.body);
  const error = validate(game); if (error) return res.status(400).json({ error });
  const info = db.prepare(`INSERT INTO games
    (title,platform,status,hours_played,completion_percent,trophies_earned,trophies_total,rating,priority,favorite,wishlist,genre,developer,release_year,tags,notes,cover_url,started_at,completed_at)
    VALUES (@title,@platform,@status,@hours_played,@completion_percent,@trophies_earned,@trophies_total,@rating,@priority,@favorite,@wishlist,@genre,@developer,@release_year,@tags,@notes,@cover_url,@started_at,@completed_at)`).run(game);
  res.status(201).json(db.prepare('SELECT * FROM games WHERE id=?').get(info.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  if (!db.prepare('SELECT id FROM games WHERE id=?').get(req.params.id)) return res.status(404).json({ error: 'Jeu introuvable.' });
  const game = normalizeGame(req.body);
  const error = validate(game); if (error) return res.status(400).json({ error });
  db.prepare(`UPDATE games SET title=@title,platform=@platform,status=@status,hours_played=@hours_played,completion_percent=@completion_percent,
    trophies_earned=@trophies_earned,trophies_total=@trophies_total,rating=@rating,priority=@priority,favorite=@favorite,wishlist=@wishlist,
    genre=@genre,developer=@developer,release_year=@release_year,tags=@tags,notes=@notes,cover_url=@cover_url,started_at=@started_at,
    completed_at=@completed_at,updated_at=CURRENT_TIMESTAMP WHERE id=@id`).run({ ...game, id: req.params.id });
  res.json(db.prepare('SELECT * FROM games WHERE id=?').get(req.params.id));
});

router.patch('/:id/toggle', (req, res) => {
  const field = req.body?.field;
  if (!['favorite','wishlist'].includes(field)) return res.status(400).json({ error: 'Champ invalide.' });
  const game = db.prepare('SELECT * FROM games WHERE id=?').get(req.params.id);
  if (!game) return res.status(404).json({ error: 'Jeu introuvable.' });
  db.prepare(`UPDATE games SET ${field}=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(game[field] ? 0 : 1, req.params.id);
  res.json(db.prepare('SELECT * FROM games WHERE id=?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM games WHERE id=?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Jeu introuvable.' });
  res.status(204).end();
});

module.exports = router;

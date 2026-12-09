const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    })
  : new Pool({
      host: 'postgres-service',
      port: 5432,
      user: 'appuser',
      password: 'apppassword',
      database: 'appdb',
    });

async function setupDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      text VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);
  console.log('Database table ready');
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'Backend is running' });
});

app.get('/api/messages', async (req, res) => {
  const result = await pool.query('SELECT * FROM messages ORDER BY id DESC');
  res.json(result.rows);
});

app.post('/api/messages', async (req, res) => {
  const { text, sender_name, sender_email } = req.body;
  const result = await pool.query(
    'INSERT INTO messages (text, sender_name, sender_email) VALUES ($1, $2, $3) RETURNING *',
    [text, sender_name, sender_email]
  );
  res.json(result.rows[0]);
});
app.delete('/api/messages/:id', async (req, res) => {
  const { id } = req.params;
  await pool.query('DELETE FROM messages WHERE id = $1', [id]);
  res.json({ success: true, message: `Message ${id} deleted` });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  setupDatabase().catch(err => {
    console.log('Database not reachable yet:', err.message);
  });
});

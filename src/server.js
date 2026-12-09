import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { openDatabase } from './db.js';

const PORT = Number(process.env.PORT) || 3000;
const DB_FILE = process.env.DB_FILE || fileURLToPath(new URL('../data/tagasiside.db', import.meta.url));

const repo = openDatabase(DB_FILE);
const app = createApp({ repo });

app.listen(PORT, () => {
  console.log(`Tagasiside rakendus: http://localhost:${PORT}`);
  console.log(`Ülevaade õpetajale:  http://localhost:${PORT}/ulevaade`);
});

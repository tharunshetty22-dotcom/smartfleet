import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';

const port = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB(process.env.MONGODB_URI);
  } catch (err) {
    console.error('Database connection failed:', err.message);
    console.error('Starting server anyway so /api/health can report the state.');
  }
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

start();
require('dotenv').config();
const connectDB = require('./config/db');
const createApp = require('./app');

const PORT = process.env.PORT || 5001;

async function startServer() {
  try {
    await connectDB();
    console.log('Connected to MongoDB');

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`BorrowBuddy backend running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start BorrowBuddy backend:', err.message);
    process.exit(1);
  }
}

startServer();

const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the provided URI or process.env.MONGO_URI.
 */
async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }
  const conn = await mongoose.connect(uri);
  return conn;
}

module.exports = connectDB;

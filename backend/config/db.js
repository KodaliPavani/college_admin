const mongoose = require('mongoose');

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not configured');
  }

  await mongoose.connect(process.env.MONGO_URI, { dbName: 'college_admin' });
  console.log(`MongoDB connected to ${mongoose.connection.name}`);
};

module.exports = connectDB;
 
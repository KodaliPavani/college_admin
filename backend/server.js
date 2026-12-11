require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('College Admin API is running');
});

app.use('/api/faculty', require('./routes/faculty'));
app.use('/api/students', require('./routes/students'));
app.use('/api/courses', require('./routes/courses'));

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must contain valid JSON' });
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation failed',
      details: Object.values(err.errors).map(({ path, message }) => ({ field: path, message }))
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      error: 'A record with this unique value already exists',
      fields: Object.keys(err.keyPattern || {})
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid field value', field: err.path });
  }

  console.error('Request failed:', err);
  return res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Server startup failed:', err.message);
    process.exitCode = 1;
  });
}

module.exports = app;
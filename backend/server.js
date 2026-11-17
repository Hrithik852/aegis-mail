// backend/server.js
const app = require('./src/app');
const connectDB = require('./src/config/db.config');
const env = require('./src/config/env.config');

const startServer = async () => {
  await connectDB();
  const PORT = parseInt(env.PORT, 10) || 5000;
  const HOST = '0.0.0.0';

  app.listen(PORT, HOST, () => {
    console.log(`🚀 Server running in ${env.NODE_ENV} mode on http://${HOST}:${PORT}`);
  });
};

startServer();

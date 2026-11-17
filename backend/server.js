// backend/server.js
const app = require('./src/app');
const connectDB = require('./src/config/db.config');
const env = require('./src/config/env.config');

const startServer = async () => {
  await connectDB();
  app.listen(env.PORT, () => {
    console.log(`🚀 Server running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`);
  });
};

startServer();

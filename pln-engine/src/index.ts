import express from 'express';

const app = express();

// Start the application
app.listen(process.env.PORT || process.env.PLN_ENGINE_PORT || 8001, () => {
  console.log(`Application started on port ${process.env.PORT || process.env.PLN_ENGINE_PORT || 8001}`);
});

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');

  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');

  process.exit(0);
});

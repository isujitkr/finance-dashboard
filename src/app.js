require("dotenv").config();

const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 8000;
const connectDB = require('./config/db');
const routes = require('./routes/index');
const rateLimit = require('express-rate-limit');


connectDB();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || `http://localhost:${PORT}`,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

app.use(cookieParser());

const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
});
app.use('/api', limiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
 
app.use('/api', routes);
 
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Api is running',
  });
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = app;
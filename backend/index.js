require('dotenv').config();
console.log("SERVER STARTING... ");
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

console.log(" LOADED ENVIRONMENT VARIABLES:");
console.log(" DB_HOST:", process.env.DB_HOST || "⚠️ NOT SET");
console.log(" DB_PORT:", process.env.DB_PORT || "⚠️ NOT SET");

const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3000;

// Allow frontend requests 
app.use(cors({
  origin: 'https://devweb2024.cis.strath.ac.uk',
  methods: 'GET,POST,PUT,DELETE',
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'Set-Cookie']
}));


// Enable Express to read JSON & cookies
app.use(express.json());
app.use(cookieParser());

// Register Routes
app.use('/auth', authRoutes);
app.use('/api', apiRoutes);

// Start Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at 0.0.0.0:${PORT}`);
});
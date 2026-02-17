require('dotenv').config();
const mysql = require('mysql2');

console.log("🔍 DEBUG: db.js is being executed!");  
console.log("🔍 Connecting to MySQL at:", process.env.DB_HOST); 
console.log("🔍 ENV: DB_HOST =", process.env.DB_HOST); 
console.log("🔍 ENV: DB_USER =", process.env.DB_USER);
console.log("🔍 ENV: DB_NAME =", process.env.DB_NAME);

// Create a MySQL connection pool
const pool = mysql.createPool({
  host: "devweb2024.cis.strath.ac.uk",       
  user: process.env.DB_USER,       
  password: process.env.DB_PASSWORD, 
  database: process.env.DB_NAME,   
  port: process.env.DB_PORT || 3306, 
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 5000,
  timezone: 'local'
});

// Test the database connection
pool.getConnection((err, connection) => {
  if (err) {
    console.error('Database connection failed:', err.message);
  } else {
    console.log('Database connected successfully!');
    connection.release();
  }
});

module.exports = pool.promise();

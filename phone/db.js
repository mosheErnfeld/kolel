import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();
 
const pool = mysql.createPool({
    host: '127.0.0.1',
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 50,
    queueLimit: 0
});

pool.on('error', err => {
    console.error('MySQL Pool Error:', err);
});

export default pool;
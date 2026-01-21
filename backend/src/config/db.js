import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

let pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT, 
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});


async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log("✅ Conectado correctamente a la base de datos de Messina");
    connection.release();
  } catch (error) {
    console.error("❌ Error al conectar a la base de datos:", error);
  }

}

testConnection();

export default pool;

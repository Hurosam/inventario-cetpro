// Este script se utiliza para inicializar la base de datos MySQL.
// Se conecta al servidor MySQL, crea la base de datos si no existe,
// y luego crea todas las tablas necesarias para la aplicación.

const mysql = require('mysql2/promise');

// --- CONFIGURACIÓN DE LA BASE DE DATOS ---
// Ajusta estos valores si tu configuración de XAMPP es diferente.
// Por defecto, el usuario es 'root' y no tiene contraseña.
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'inventario_cetpro_local' // Nombre de la base de datos a crear/usar
};

const SQL_QUERIES = [
    // --- Creación de Tablas ---
    `CREATE TABLE IF NOT EXISTS pisos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nombre VARCHAR(100) NOT NULL UNIQUE,
      creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS ubicaciones (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nombre VARCHAR(255) NOT NULL,
      descripcion TEXT,
      pisoId INT,
      creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (pisoId) REFERENCES pisos(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS responsables (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nombre VARCHAR(255) NOT NULL,
      cargo VARCHAR(100),
      creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS bienes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nOrden INT,
      tipo ENUM('Interno', 'Patrimonial') NOT NULL,
      denominacion VARCHAR(255) NOT NULL,
      codigoPatrimonial VARCHAR(100),
      codigoInterno VARCHAR(100),
      marca VARCHAR(100),
      modelo VARCHAR(100),
      serie VARCHAR(100),
      cantidad INT NOT NULL DEFAULT 1,
      color VARCHAR(50),
      dimensiones VARCHAR(100),
      situacion VARCHAR(100),
      estadoConservacion CHAR(1) COMMENT 'B: Bueno, R: Regular, M: Malo',
      otrosDetalles TEXT,
      imageUrl VARCHAR(1024),
      ubicacionId INT,
      responsableId INT,
      fechaRegistro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (ubicacionId) REFERENCES ubicaciones(id) ON DELETE SET NULL,
      FOREIGN KEY (responsableId) REFERENCES responsables(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS contadores (
      nombre VARCHAR(50) PRIMARY KEY,
      ultimoValor INT NOT NULL DEFAULT 0
    );`,
    
    // --- Inserción de Datos Iniciales ---
    `INSERT INTO contadores (nombre, ultimoValor) 
     VALUES ('nOrdenBienes', 0)
     ON DUPLICATE KEY UPDATE nombre='nOrdenBienes';` // Evita error si el script se corre de nuevo
];

// --- FUNCIÓN PRINCIPAL DEL SCRIPT ---
async function initializeDatabase() {
    let connection;
    try {
        // 1. Conectarse al servidor MySQL SIN especificar una base de datos
        connection = await mysql.createConnection({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password,
        });
        console.log('✅ Conectado al servidor MySQL.');

        // 2. Crear la base de datos
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
        console.log(`✅ Base de datos "${dbConfig.database}" asegurada.`);
        
        // 3. Cerrar la conexión inicial y reconectar a la base de datos específica
        await connection.end();
        connection = await mysql.createConnection(dbConfig);
        console.log(`✅ Reconectado a la base de datos "${dbConfig.database}".`);

        // 4. Ejecutar todas las consultas de creación de tablas
        console.log('🚀 Creando tablas...');
        for (const query of SQL_QUERIES) {
            await connection.query(query);
        }
        console.log('✅ Todas las tablas han sido creadas con éxito.');

    } catch (error) {
        console.error('❌ Error durante la inicialización de la base de datos:', error);
    } finally {
        if (connection) {
            await connection.end();
            console.log('🔌 Conexión cerrada.');
        }
    }
}

// Ejecutar la función
initializeDatabase();
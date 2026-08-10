import { Sequelize } from 'sequelize';
import sqlJsAsSqlite3 from 'sql.js-as-sqlite3';
import fs from 'fs';

// Render provides DATABASE_URL when you attach a PostgreSQL database
const DATABASE_URL = process.env.DATABASE_URL;

// Old RDS-style connection (kept for backwards compatibility)
const isUsingRDS = process.env.RDS_HOSTNAME && process.env.RDS_USERNAME && process.env.RDS_PASSWORD;

export let sequelize;

if (DATABASE_URL) {
  // ✅ PRODUCTION MODE (Render, Heroku, etc.)
  // Uses PostgreSQL via a single connection string
  console.log('🐘 Using PostgreSQL (production mode)');

  sequelize = new Sequelize(DATABASE_URL, {
    dialect: 'postgres',
    logging: false,
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false  // Render requires SSL
      }
    }
  });
} else if (isUsingRDS) {
  // AWS RDS mode (kept for compatibility)
  const dbType = process.env.DB_TYPE || 'mysql';
  const defaultPorts = { mysql: 3306, postgres: 5432 };

  sequelize = new Sequelize({
    database: process.env.RDS_DB_NAME,
    username: process.env.RDS_USERNAME,
    password: process.env.RDS_PASSWORD,
    host: process.env.RDS_HOSTNAME,
    port: process.env.RDS_PORT || defaultPorts[dbType],
    dialect: dbType,
    logging: false
  });
} else {
  // ✅ LOCAL DEVELOPMENT MODE
  // Uses SQLite (file-based, no setup needed)
  console.log('💾 Using SQLite (local development mode)');

  sequelize = new Sequelize({
    dialect: 'sqlite',
    dialectModule: sqlJsAsSqlite3,
    logging: false
  });

  // Save database to file after write operations
  sequelize.addHook('afterCreate', saveDatabaseToFile);
  sequelize.addHook('afterDestroy', saveDatabaseToFile);
  sequelize.addHook('afterUpdate', saveDatabaseToFile);
  sequelize.addHook('afterSave', saveDatabaseToFile);
  sequelize.addHook('afterUpsert', saveDatabaseToFile);
  sequelize.addHook('afterBulkCreate', saveDatabaseToFile);
  sequelize.addHook('afterBulkDestroy', saveDatabaseToFile);
  sequelize.addHook('afterBulkUpdate', saveDatabaseToFile);
}

export async function saveDatabaseToFile() {
  try {
    const dbInstance = await sequelize.connectionManager.getConnection();
    const binaryArray = dbInstance.database.export();
    const buffer = Buffer.from(binaryArray);
    fs.writeFileSync('database.sqlite', buffer);
  } catch {
    // Silently ignore - only applies to SQLite mode
  }
}
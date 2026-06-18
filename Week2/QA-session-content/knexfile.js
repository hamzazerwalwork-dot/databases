// Update with your config settings.

export default {
  development: {
    client: 'pg',
    connection: {
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT) || 5432,
      user: process.env.PGUSER || 'hyfuser',
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE || 'userdb'
    },
    seeds: {
      directory: new URL('./seeds', import.meta.url).pathname
    },
    migrations: {
      directory: new URL('./migrations', import.meta.url).pathname
    }
  },
};

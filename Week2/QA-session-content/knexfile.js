// Update with your config settings.

import { createPgConfig } from '../../shared/pg-connection.js';

export default {
  development: {
    client: 'pg',
    connection: createPgConfig('userdb'),
    seeds: {
      directory: new URL('./seeds', import.meta.url).pathname
    },
    migrations: {
      directory: new URL('./migrations', import.meta.url).pathname
    }
  },
};

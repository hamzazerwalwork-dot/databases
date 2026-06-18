/**
 * Shared MongoDB connection configuration and lifecycle helpers.
 *
 * Usage (CommonJS):
 *   const { MongoClient } = require("mongodb");
 *   const { MONGO_DEFAULT_URL, withMongoClient } = require("../../shared/mongo-connection.cjs");
 *
 *   await withMongoClient(new MongoClient(MONGO_DEFAULT_URL), async (client) => {
 *     const db = client.db("company");
 *     // ... use db ...
 *   });
 */

const MONGO_DEFAULT_URL = "mongodb://127.0.0.1:27017/";

async function withMongoClient(client, fn) {
  try {
    await client.connect();
    return await fn(client);
  } finally {
    await client.close();
  }
}

module.exports = { MONGO_DEFAULT_URL, withMongoClient };

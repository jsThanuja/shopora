const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');

const originalConnect = mongoose.connect;
const originalLog = console.log;
const originalMongoUri = process.env.MONGO_URI;

after(() => {
  mongoose.connect = originalConnect;
  console.log = originalLog;
  if (originalMongoUri === undefined) delete process.env.MONGO_URI;
  else process.env.MONGO_URI = originalMongoUri;
});

test('connects to the shopora database even when the URI names another database', async () => {
  process.env.MONGO_URI = 'mongodb+srv://user:password@cluster.example/test';
  let connectionOptions;
  mongoose.connect = async (uri, options) => {
    connectionOptions = options;
    return { connection: { host: 'cluster.example', name: options.dbName } };
  };
  console.log = () => {};

  const connection = await connectDB();

  assert.equal(connection.connection.name, 'shopora');
  assert.deepEqual(connectionOptions, { dbName: 'shopora', serverSelectionTimeoutMS: 10000 });
});

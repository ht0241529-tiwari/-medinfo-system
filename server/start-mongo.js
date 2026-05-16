const { MongoMemoryServer } = require('mongodb-memory-server');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'local-mongo-data');

if (!fs.existsSync(dbPath)) {
  fs.mkdirSync(dbPath, { recursive: true });
}

async function startMongoDB() {
  console.log('Starting local MongoDB server. This may take a moment to download the binary the first time...');
  
  const mongod = await MongoMemoryServer.create({
    instance: {
      port: 27017,
      dbPath: dbPath,
    }
  });

  const uri = mongod.getUri();
  console.log(`✅ Local MongoDB is now running on: ${uri}`);
  console.log(`✅ Data is stored locally in: ${dbPath}`);
  console.log('Keep this process running! (Press Ctrl+C to stop)');
}

startMongoDB().catch(err => {
  console.error('Failed to start local MongoDB:', err);
  process.exit(1);
});

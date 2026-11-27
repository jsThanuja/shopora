const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const connectDB = require('./config/db');
const Plant = require('./models/Plant');

const plants = [
  { name: 'Monstera Deliciosa', category: 'Indoor', description: 'A lush tropical statement plant with iconic split leaves.', price: 28, stock: 24 },
  { name: 'Snake Plant', category: 'Indoor', description: 'A hardy upright plant suited to bright or low-light rooms.', price: 18, stock: 35 },
  { name: 'Cherry Tomato', category: 'Vegetables', description: 'Compact tomato plants for sunny balconies and gardens.', price: 12, stock: 40 },
  { name: 'Sweet Basil', category: 'Herbs', description: 'Fragrant culinary basil for fresh everyday cooking.', price: 8, stock: 50 },
  { name: 'Peace Lily', category: 'Indoor', description: 'Elegant green foliage with graceful white blooms.', price: 22, stock: 20 },
  { name: 'Rosemary', category: 'Herbs', description: 'An aromatic evergreen herb for gardens and kitchen pots.', price: 10, stock: 32 },
  { name: 'Bell Pepper', category: 'Vegetables', description: 'Productive pepper plants for warm, sunny spaces.', price: 14, stock: 28 },
  { name: 'Boston Fern', category: 'Outdoor', description: 'Soft feathery fronds ideal for shaded porches.', price: 16, stock: 18 },
];

async function seed() {
  await connectDB();
  await Plant.deleteMany({});
  await Plant.insertMany(plants);
  console.log(`Seeded ${plants.length} plants.`);
  process.exit(0);
}

seed().catch((error) => {
  console.error(error.message);
  process.exit(1);
});


const crypto = require('crypto');

function testSeededHash() {
    const todaySeed = new Date().toISOString().split('T')[0];
    const numProducts = 1000;
    const products = [];

    // Generate 1000 products with the same tier score but random organic scores
    for (let i = 0; i < numProducts; i++) {
        products.push({
            _id: new mongoose.Types.ObjectId(), // Dummy ObjectId
            tierScore: 5000,
            organicScore: Math.floor(Math.random() * 1000),
        });
    }

    // 1. Precompute hash
    const start = Date.now();
    products.forEach(p => {
        p._seededHash = parseInt(crypto.createHash('md5').update(todaySeed + p._id.toString()).digest('hex').slice(0, 8), 16);
    });
    console.log('Precomputation took:', Date.now() - start, 'ms');

    // Measure collisions
    const hashCounts = new Map();
    let collisions = 0;
    products.forEach(p => {
        if (hashCounts.has(p._seededHash)) collisions++;
        hashCounts.set(p._seededHash, (hashCounts.get(p._seededHash) || 0) + 1);
    });
    console.log('Collisions out of 1000 products:', collisions);

    // 2. Sort
    products.sort((a, b) => {
        if (b.tierScore !== a.tierScore) return b.tierScore - a.tierScore;
        if (a._seededHash !== b._seededHash) return b._seededHash - a._seededHash;
        return b.organicScore - a.organicScore;
    });

    // 3. Pagination Test
    const limit = 20;
    const page1 = products.slice(0, limit);
    const page2 = products.slice(limit, limit * 2);

    const page1Ids = new Set(page1.map(p => p._id.toString()));
    const page2Ids = new Set(page2.map(p => p._id.toString()));

    let overlaps = 0;
    page2Ids.forEach(id => {
        if (page1Ids.has(id)) overlaps++;
    });

    console.log('Items in page 1:', page1.length);
    console.log('Items in page 2:', page2.length);
    console.log('Overlaps between page 1 and page 2:', overlaps);
}

const mongoose = require('mongoose');
testSeededHash();

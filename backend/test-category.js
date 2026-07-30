
const mongoose = require('mongoose');

function testCompatibility(mFound, sFound, ssFound) {
    let isCompatible = true;
    
    if (mFound.length > 0 && sFound.length > 0) {
        const mIds = mFound.map(m => m._id.toString());
        const hasIntersection = sFound.some(s => mIds.includes(s.mainCategory.toString()));
        if (!hasIntersection) isCompatible = false;
    }
    
    if (isCompatible && sFound.length > 0 && ssFound.length > 0) {
        const sIds = sFound.map(s => s._id.toString());
        const hasIntersection = ssFound.some(ss => sIds.includes(ss.subCategory.toString()));
        if (!hasIntersection) isCompatible = false;
    }
    
    if (isCompatible && mFound.length > 0 && ssFound.length > 0 && sFound.length === 0) {
        isCompatible = false;
    }
    
    return isCompatible;
}

const electronics = { _id: '1' };
const fashion = { _id: '2' };
const smartphones = { _id: '3', mainCategory: '1' };
const laptops = { _id: '4', mainCategory: '1' };
const shirts = { _id: '5', mainCategory: '2' };
const iphones = { _id: '6', subCategory: '3' };

console.log('Test 1 (Electronics + Smartphones):', testCompatibility([electronics], [smartphones], [])); // true
console.log('Test 2 (Fashion + Smartphones):', testCompatibility([fashion], [smartphones], [])); // false
console.log('Test 3 (Electronics + Fashion + Smartphones):', testCompatibility([electronics, fashion], [smartphones], [])); // true
console.log('Test 4 (Electronics + iPhones):', testCompatibility([electronics], [], [iphones])); // false
console.log('Test 5 (Smartphones + iPhones):', testCompatibility([], [smartphones], [iphones])); // true
console.log('Test 6 (Smartphones only):', testCompatibility([], [smartphones], [])); // true

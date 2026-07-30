
const assert = require('assert');

function partitionAndSimplify(inputNodes) {
    if (inputNodes.length === 0) return [];
    
    // Helper to check if two nodes share ancestry
    function shareAncestry(nodeA, nodeB) {
        return nodeA.ancestors.includes(nodeB.id) || nodeB.ancestors.includes(nodeA.id);
    }
    
    // 1. Build connected components
    const components = [];
    for (const node of inputNodes) {
        let added = false;
        // Try to add to an existing component
        for (const comp of components) {
            // A node belongs to a component if it shares ancestry with AT LEAST ONE node in that component
            if (comp.some(compNode => shareAncestry(node, compNode))) {
                comp.push(node);
                added = true;
                break; // Assuming components are disjoint. If not, we might need a proper union-find.
            }
        }
        if (!added) {
            components.push([node]);
        }
    }
    
    // Wait, union-find is safer if a node bridges two components (which shouldn't happen in a tree hierarchy
    // unless they share a common ancestor that wasn't included, but we check absolute ancestry).
    // Let's do a strict component building:
    let changed = true;
    while(changed) {
        changed = false;
        for (let i = 0; i < components.length; i++) {
            for (let j = i + 1; j < components.length; j++) {
                // If any node in comp i shares ancestry with any node in comp j
                const connected = components[i].some(ni => components[j].some(nj => shareAncestry(ni, nj)));
                if (connected) {
                    components[i] = components[i].concat(components[j]);
                    components.splice(j, 1);
                    changed = true;
                    break;
                }
            }
            if(changed) break;
        }
    }
    
    // 2. For each component, find deepest node(s)
    const finalQueryNodes = [];
    for (const comp of components) {
        const deepestInComp = comp.filter(node => {
            return !comp.some(otherNode => 
                otherNode.id !== node.id && otherNode.ancestors.includes(node.id)
            );
        });
        // 3. Add deepest to final query
        finalQueryNodes.push(...deepestInComp.map(n => n.id));
    }
    
    // Sort to make testing deterministic
    return finalQueryNodes.sort();
}

const electronics = { id: 'Electronics', ancestors: ['Electronics'] };
const fashion = { id: 'Fashion', ancestors: ['Fashion'] };
const smartphones = { id: 'Smartphones', ancestors: ['Electronics', 'Smartphones'] };
const iphones = { id: 'iPhones', ancestors: ['Electronics', 'Smartphones', 'iPhones'] };
const shirts = { id: 'Shirts', ancestors: ['Fashion', 'Shirts'] };

const test1 = partitionAndSimplify([electronics, smartphones]);
console.log('Test 1 (Electronics + Smartphones):', test1);
assert.deepStrictEqual(test1, ['Smartphones']);

const test2 = partitionAndSimplify([fashion, smartphones]);
console.log('Test 2 (Fashion + Smartphones):', test2);
assert.deepStrictEqual(test2, ['Fashion', 'Smartphones'].sort());

const test3 = partitionAndSimplify([electronics, fashion, smartphones]);
console.log('Test 3 (Electronics + Fashion + Smartphones):', test3);
assert.deepStrictEqual(test3, ['Fashion', 'Smartphones'].sort());

const test4 = partitionAndSimplify([electronics, iphones]);
console.log('Test 4 (Electronics + iPhones):', test4);
assert.deepStrictEqual(test4, ['iPhones']);

const test5 = partitionAndSimplify([electronics, iphones, smartphones]);
console.log('Test 5 (Electronics + iPhones + Smartphones):', test5);
assert.deepStrictEqual(test5, ['iPhones']);

console.log('ALL TESTS PASSED!');

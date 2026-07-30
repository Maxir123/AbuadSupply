
function testCompatibility(inputNodes) {
    // 1. Build ancestor chains for all input nodes
    const allSelectedIds = inputNodes.map(n => n.id);
    
    // In our mock, each node has an 'ancestors' array representing its full chain up to root (including itself)
    // The deepest selected nodes are those that are NOT an ancestor of any OTHER selected node
    const deepestNodes = inputNodes.filter(node => {
        // Is 'node' an ancestor of any OTHER node in the input?
        // If yes, it's not the deepest.
        return !inputNodes.some(otherNode => 
            otherNode.id !== node.id && otherNode.ancestors.includes(node.id)
        );
    });
    
    // 2. The overall selection is COMPATIBLE if every selected ID appears somewhere in the ancestor chain of the deepest selected node(s)
    let isCompatible = true;
    for (const selectedId of allSelectedIds) {
        // Does this selectedId appear in the ancestor chain of ANY of the deepest nodes?
        const appearsInDeepest = deepestNodes.some(deepNode => deepNode.ancestors.includes(selectedId));
        if (!appearsInDeepest) {
            isCompatible = false;
            break;
        }
    }
    
    // If compatible, we simplify to only the deepest nodes
    const query = isCompatible ? deepestNodes.map(n => n.id) : 'FALLBACK_TO_OR';
    
    return { isCompatible, deepestNodes: deepestNodes.map(n => n.id), query };
}

// Mock nodes with their full ancestor chains (including themselves)
const electronics = { id: 'Electronics', ancestors: ['Electronics'] };
const fashion = { id: 'Fashion', ancestors: ['Fashion'] };
const smartphones = { id: 'Smartphones', ancestors: ['Electronics', 'Smartphones'] };
const iphones = { id: 'iPhones', ancestors: ['Electronics', 'Smartphones', 'iPhones'] };
const shirts = { id: 'Shirts', ancestors: ['Fashion', 'Shirts'] };

console.log('Test 1 (Electronics + Smartphones):', testCompatibility([electronics, smartphones]));
console.log('Test 2 (Fashion + Smartphones):', testCompatibility([fashion, smartphones]));
console.log('Test 3 (Electronics + Fashion + Smartphones):', testCompatibility([electronics, fashion, smartphones]));
console.log('Test 4 (Electronics + iPhones):', testCompatibility([electronics, iphones]));
console.log('Test 5 (Electronics + iPhones + Smartphones):', testCompatibility([electronics, iphones, smartphones]));



function testCompatibility(inputNodes) {
    if (inputNodes.length <= 1) return { isCompatible: true, deepestNodes: inputNodes.map(n => n.id) };
    
    // A node 'shares ancestry' with another node if one is in the ancestor chain of the other.
    // The user's rule: 'INCOMPATIBLE only when a selected ID genuinely does not appear in the ancestor chain of any other selected node'
    // Wait, 'does not appear in the ancestor chain of any other selected node' means it is NOT an ancestor of any other node.
    // AND we also know deepest nodes don't appear in the ancestor chain of any other node!
    // If [Electronics, Smartphones], Smartphones is NOT an ancestor of Electronics.
    // So Smartphones does not appear in the ancestor chain of any other node!
    // But [Electronics, Smartphones] IS compatible.
    
    // So 'shares ancestry' must mean: 'For every node A, there exists SOME OTHER node B such that A is an ancestor of B, OR B is an ancestor of A.'
    
    let isCompatible = true;
    for (const node of inputNodes) {
        let sharesAncestry = false;
        for (const other of inputNodes) {
            if (node.id === other.id) continue;
            // Does node appear in other's ancestor chain? (node is ancestor of other)
            if (other.ancestors.includes(node.id)) sharesAncestry = true;
            // Does other appear in node's ancestor chain? (other is ancestor of node)
            if (node.ancestors.includes(other.id)) sharesAncestry = true;
        }
        if (!sharesAncestry) {
            isCompatible = false;
            break;
        }
    }
    
    // Find deepest nodes: nodes that are not ancestors of any other node in the set
    const deepestNodes = inputNodes.filter(node => {
        return !inputNodes.some(otherNode => 
            otherNode.id !== node.id && otherNode.ancestors.includes(node.id)
        );
    });
    
    return { isCompatible, deepestNodes: deepestNodes.map(n => n.id) };
}

const electronics = { id: 'Electronics', ancestors: ['Electronics'] };
const fashion = { id: 'Fashion', ancestors: ['Fashion'] };
const smartphones = { id: 'Smartphones', ancestors: ['Electronics', 'Smartphones'] };
const iphones = { id: 'iPhones', ancestors: ['Electronics', 'Smartphones', 'iPhones'] };
const shirts = { id: 'Shirts', ancestors: ['Fashion', 'Shirts'] };

console.log('Test 1 (Electronics + Smartphones):', testCompatibility([electronics, smartphones])); // Expected: true, deepest: Smartphones
console.log('Test 2 (Fashion + Smartphones):', testCompatibility([fashion, smartphones])); // Expected: false
console.log('Test 3 (Electronics + Fashion + Smartphones):', testCompatibility([electronics, fashion, smartphones])); // Expected: false
console.log('Test 4 (Electronics + iPhones):', testCompatibility([electronics, iphones])); // Expected: true, deepest: iPhones
console.log('Test 5 (Electronics + iPhones + Smartphones):', testCompatibility([electronics, iphones, smartphones])); // Expected: true, deepest: iPhones


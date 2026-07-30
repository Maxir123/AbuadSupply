
function testCompatibility(inputNodes) {
    if (inputNodes.length === 0) return { isCompatible: true, query: [] };
    
    // 1. Build ancestor chains. We mock this.
    // In reality, subSubCategory.subCategory gives the parent ID. We'd populate to get mainCategory ID.
    // So for any node, we can construct its full ancestor chain of IDs.
    
    const allSelectedIds = inputNodes.map(n => n.id);
    
    // Find deepest nodes (nodes that do not appear in the ancestor chain of any OTHER node in the set)
    const deepestNodes = inputNodes.filter(node => {
        return !inputNodes.some(otherNode => 
            otherNode.id !== node.id && otherNode.ancestors.includes(node.id)
        );
    });
    
    // The user's exact words: 
    // The overall selection is COMPATIBLE if every OTHER selected ID appears somewhere 
    // in the ancestor chain of the deepest selected node(s)
    let isCompatible = true;
    for (const id of allSelectedIds) {
        // Is this ID either one of the deepest nodes, or in the ancestor chain of AT LEAST ONE deepest node?
        const appearsInDeepest = deepestNodes.some(deepNode => deepNode.ancestors.includes(id));
        if (!appearsInDeepest) {
            isCompatible = false;
            break;
        }
    }
    
    // Wait, by this logic, [Fashion, Smartphones] has deepest nodes [Fashion, Smartphones].
    // 'Fashion' appears in the ancestor chain of 'Fashion' (itself).
    // 'Smartphones' appears in the ancestor chain of 'Smartphones' (itself).
    // So both appear in the ancestor chain of AT LEAST ONE deepest node!
    // This makes [Fashion, Smartphones] COMPATIBLE, which contradicts the user!
    
    // Let's implement the 'share a common ancestor' rule.
    // The user said: 'It\'s INCOMPATIBLE only when a selected ID genuinely does not appear in the ancestor chain of any other selected node'
    // For [Fashion, Smartphones], Fashion does not appear in the ancestor chain of Smartphones, and vice versa.
    // So Fashion does not appear in the ancestor chain of ANY OTHER selected node. And Smartphones doesn't either.
    // So it's INCOMPATIBLE!
    
    let isIncompatible = false;
    if (inputNodes.length > 1) {
        for (const node of inputNodes) {
            // Does 'node.id' appear in the ancestor chain of ANY OTHER selected node?
            const appearsInOther = inputNodes.some(other => other.id !== node.id && other.ancestors.includes(node.id));
            
            // Does ANY OTHER selected node appear in the ancestor chain of 'node.id'?
            const otherAppearsInMe = inputNodes.some(other => other.id !== node.id && node.ancestors.includes(other.id));
            
            // If it shares NO ancestry with ANY other node in the set, it's incompatible!
            if (!appearsInOther && !otherAppearsInMe) {
                isIncompatible = true;
                break;
            }
        }
    }
    
    isCompatible = !isIncompatible;
    
    const query = isCompatible ? deepestNodes.map(n => n.id) : 'FALLBACK_TO_OR';
    
    return { isCompatible, deepestNodes: deepestNodes.map(n => n.id), query };
}

const electronics = { id: 'Electronics', ancestors: ['Electronics'] };
const fashion = { id: 'Fashion', ancestors: ['Fashion'] };
const smartphones = { id: 'Smartphones', ancestors: ['Electronics', 'Smartphones'] };
const iphones = { id: 'iPhones', ancestors: ['Electronics', 'Smartphones', 'iPhones'] };
const shirts = { id: 'Shirts', ancestors: ['Fashion', 'Shirts'] };

console.log('Test 1 (Electronics + Smartphones):', testCompatibility([electronics, smartphones]).isCompatible); // Expected: true
console.log('Test 2 (Fashion + Smartphones):', testCompatibility([fashion, smartphones]).isCompatible); // Expected: false
console.log('Test 3 (Electronics + Fashion + Smartphones):', testCompatibility([electronics, fashion, smartphones]).isCompatible); // Expected: false (Fashion shares no ancestry)
console.log('Test 4 (Electronics + iPhones):', testCompatibility([electronics, iphones]).isCompatible); // Expected: true
console.log('Test 5 (Electronics + iPhones + Smartphones):', testCompatibility([electronics, iphones, smartphones]).isCompatible); // Expected: true


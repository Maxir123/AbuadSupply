const fs = require('fs');

const file = 'frontend-admin/components/admin/layout/DashboardSidebar.js';
let content = fs.readFileSync(file, 'utf8');

// Remove subcategories and sub-subcategories lines
content = content.replace(/.*\{ id: 7, href: "\/subcategories".*\n/g, '');
content = content.replace(/.*\{ id: 8, href: "\/sub-subcategories".*\n/g, '');

// Adjust all ids > 6
content = content.replace(/id:\s*(\d+)/g, (match, p1) => {
    let num = parseInt(p1, 10);
    if (num > 6) {
        return 'id: ' + (num - 2);
    }
    return match;
});

// Since active === 30, etc. is also present, we should replace that too:
// "active === 30" -> "active === 28"
// "active === 31" -> "active === 29"
content = content.replace(/active ===\s*(\d+)/g, (match, p1) => {
    let num = parseInt(p1, 10);
    if (num > 6) {
        return 'active === ' + (num - 2);
    }
    return match;
});


fs.writeFileSync(file, content, 'utf8');
console.log('Updated ' + file);

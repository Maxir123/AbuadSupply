const fs = require('fs');
const path = require('path');
const dir = 'frontend/src';

function walk(d) {
  let results = [];
  const list = fs.readdirSync(d);
  list.forEach(file => {
    file = path.join(d, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else if (file.endsWith('.js') || file.endsWith('.jsx')) {
      results.push(file);
    }
  });
  return results;
}

const files = walk(dir);
let updated = 0;
for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // Replace API_URL / baseURL / API_BASE usages that bypass proxy
  content = content.replace(/const (?:API_URL|baseURL|API_BASE|BASE_URL|API) = process\.env\.NEXT_PUBLIC_[A-Z_]+ \|\| ['"]http:\/\/localhost:8000['"];/g, '');
  
  // Replace references like `${API_URL}/api with `/api
  content = content.replace(/\`\$\{API_URL\}\/api/g, '`/api');
  content = content.replace(/\`\$\{baseURL\}\/api/g, '`/api');
  content = content.replace(/\`\$\{API_BASE\}\/api/g, '`/api');
  content = content.replace(/\`\$\{BASE_URL\}\/api/g, '`/api');
  content = content.replace(/\`\$\{API\}\/api/g, '`/api');
  
  content = content.replace(/\`\$\{process\.env\.NEXT_PUBLIC_API_URL(?: \|\| [^}]+)?\}\/api/g, '`/api');

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    updated++;
    console.log('Updated ' + file);
  }
}
console.log('Total files updated: ' + updated);

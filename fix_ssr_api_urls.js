const fs = require('fs');
const path = require('path');

const dir = 'frontend/src/pages';
function walk(d) {
  let results = [];
  const list = fs.readdirSync(d);
  list.forEach(file => {
    file = path.join(d, file);
    if (fs.statSync(file).isDirectory()) {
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

  if (content.includes('getServerSideProps')) {
    // Only replace axios calls inside getServerSideProps
    // A bit tricky with regex, but we can just replace ALL `axios.get('/api` and `axios.post('/api` 
    // inside the file if it has getServerSideProps, because any axios call in the file outside 
    // getServerSideProps would be in a Client component useEffect, which should use axiosInstance, not raw axios!
    
    // Check if the file imports axios directly (not axiosInstance)
    if (content.match(/import axios from ['"]axios['"]/)) {
       // Insert baseURL at the top of getServerSideProps if not there
       if (!content.includes('const baseURL = process.env.NEXT_PUBLIC_API_URL')) {
         content = content.replace(/export async function getServerSideProps[^{]*\{/, (match) => {
             return match + '\n  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";\n';
         });
         content = content.replace(/export const getServerSideProps = async [^{]*\{/, (match) => {
             return match + '\n  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";\n';
         });
       }

       content = content.replace(/axios\.(get|post|put|delete|patch)\(\s*[\`\'\"]\/api\//g, 'axios.$1(`${baseURL}/api/');
    }
  }

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    updated++;
    console.log('Fixed SSR in ' + file);
  }
}
console.log('Total fixed: ' + updated);

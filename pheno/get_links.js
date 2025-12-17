const fs = require('fs');
const data = JSON.parse(fs.readFileSync('data.json', 'utf8'));

const urls = data.map(item => item.obraz_url).join('\n');
console.log(urls);
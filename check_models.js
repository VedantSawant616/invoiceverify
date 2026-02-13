const https = require('https');
const fs = require('fs');
const path = require('path');

// Read API Key from .env.local
const envPath = path.join(__dirname, '.env.local');
let apiKey = '';

try {
    const envContent = fs.readFileSync(envPath, 'utf8');
    const match = envContent.match(/GEMINI_API_KEY=(.*)/);
    if (match && match[1]) {
        apiKey = match[1].trim();
    } else {
        // Try finding NEXT_PUBLIC_GEMINI_API_KEY
        const match2 = envContent.match(/NEXT_PUBLIC_GEMINI_API_KEY=(.*)/);
        if (match2) apiKey = match2[1].trim();
    }
} catch (e) {
    console.error('Error reading .env.local:', e.message);
    process.exit(1);
}

if (!apiKey) {
    console.error('API Key not found in .env.local');
    process.exit(1);
}

const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

console.log(`Querying models from: ${url.replace(apiKey, 'HIDDEN_KEY')}`);

https.get(url, (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        try {
            const json = JSON.parse(data);
            if (json.error) {
                console.error('API Error:', JSON.stringify(json.error, null, 2));
            } else {
                console.log('Available Models:');
                if (json.models) {
                    const validModels = json.models.filter(m => m.name.startsWith('models/gemini'));
                    validModels.forEach(m => {
                        console.log(m.name);
                    });
                    if (validModels.length === 0) {
                        console.log('No Gemini models found. All models:', json.models.map(m => m.name));
                    }
                } else {
                    console.log('No models found in response.');
                }
            }
        } catch (e) {
            console.error('Failed to parse response:', e.message);
            console.log('Raw response:', data);
        }
    });
}).on('error', (e) => {
    console.error('Network error:', e.message);
});

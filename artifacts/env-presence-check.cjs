const fs = require('fs');
const env = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
const keys = [
  'DATABASE_URL', 'AUTH_SECRET', 'AUTH_URL', 'NEXT_PUBLIC_APP_URL',
  'GEMINI_API_KEY', 'QWEN_API_KEY', 'DEEPSEEK_API_KEY', 'KIMI_API_KEY',
  'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET',
  'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_STORAGE_BUCKET',
  'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'CRON_SECRET'
];
const rows = keys.map((key) => {
  const re = new RegExp(`^${key}\\s*=\\s*(.*)$`, 'm');
  const match = env.match(re);
  const raw = match?.[1]?.replace(/^['\"]|['\"]$/g, '').trim() ?? '';
  const placeholder = /replace-with|example|localhost|postgres:postgres/.test(raw);
  return { key, present: Boolean(raw), placeholder };
});
console.log(JSON.stringify(rows, null, 2));

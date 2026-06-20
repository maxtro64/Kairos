const appUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.AUTH_URL || "http://localhost:3000";
const cronSecret = process.env.CRON_SECRET;

const response = await fetch(`${appUrl.replace(/\/$/, "")}/api/cron/jobs`, {
  method: "POST",
  headers: cronSecret ? { Authorization: `Bearer ${cronSecret}` } : undefined,
});

const body = await response.text();
if (!response.ok) {
  console.error(body);
  process.exit(1);
}

console.log(body);

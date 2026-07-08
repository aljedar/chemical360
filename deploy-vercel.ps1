$DB_URL = "postgresql://neondb_owner:npg_hk8qXyur3EeB@ep-still-star-amfpe18h-pooler.c-5.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
$AUTH_SECRET = "f638c2676-b126-4e25-b0c2-bdee68045669"

# Pusher Keys
$P_APP_ID = "2154543"
$P_KEY = "3eea58b3e0ba0c49c66f"
$P_SECRET = "fbeeb685dc7a7b612829"
$P_CLUSTER = "mt1"

Write-Host "🚀 Starting Vercel Production Deployment for ARC System (Full Real-time)..." -ForegroundColor Cyan

# Deploy to Vercel with all necessary variables
# NEXT_PUBLIC_ variables MUST be in --build-env to work in the browser
npx vercel --prod --name arc `
  --env DATABASE_URL=$DB_URL `
  --env NEXTAUTH_SECRET=$AUTH_SECRET `
  --env PUSHER_APP_ID=$P_APP_ID `
  --env NEXT_PUBLIC_PUSHER_KEY=$P_KEY `
  --env PUSHER_SECRET=$P_SECRET `
  --env NEXT_PUBLIC_PUSHER_CLUSTER=$P_CLUSTER `
  --build-env DATABASE_URL=$DB_URL `
  --build-env NEXT_PUBLIC_PUSHER_KEY=$P_KEY `
  --build-env NEXT_PUBLIC_PUSHER_CLUSTER=$P_CLUSTER `
  --yes

Write-Host "✨ Deployment command sent! Chat should be functional in ~2 minutes." -ForegroundColor Green

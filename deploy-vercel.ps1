$DB_URL = "postgresql://neondb_owner:npg_y3blQep6KoNr@ep-cool-surf-amsf2cj5-pooler.c-5.us-east-1.aws.neon.tech/neondb?sslmode=require"
$AUTH_SECRET = "f638c2676-b126-4e25-b0c2-bdee68045669"

Write-Host "🚀 Starting Vercel Production Deployment for JSF CRM..." -ForegroundColor Cyan

# Deploy to Vercel with both runtime and build-time variables
npx vercel --prod `
  --env DATABASE_URL=$DB_URL `
  --build-env DATABASE_URL=$DB_URL `
  --env NEXTAUTH_SECRET=$AUTH_SECRET `
  --yes

Write-Host "✨ Deployment command sent! Check Vercel dashboard for build status." -ForegroundColor Green

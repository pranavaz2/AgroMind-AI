# AgroMind Deployment

This project deploys as three backend resources and one mobile build:

- `agromind-postgres`: PostgreSQL database
- `agromind-ai-service`: FastAPI TensorFlow prediction service
- `agromind-api`: Express API, Prisma, Cloudinary, Gemini fallback, weather, auth
- Expo/EAS mobile app build

## 1. Backend on Render

Use the root `render.yaml` blueprint.

If you configure the `agromind-api` service manually in Render, use:

```bash
# Build command
npm install && npx prisma generate

# Start command
npm run prisma:repair && npx prisma migrate deploy && npm start
```

Do not run `npx prisma migrate deploy` in the build command. The database
migration step should run when the service starts so failed migration history
can be repaired first.

The blueprint uses Render's free plans for the two web services and Postgres.
Free services are good for testing, but they can spin down when idle and free
Postgres databases can expire. Upgrade the plans before production use.

Before creating the blueprint, set these secret environment variables in Render
if you want image uploads, Gemini fallback, and live weather to work:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `GEMINI_API_KEY`
- `OPENWEATHER_API_KEY`

The API can boot without those optional provider keys. Endpoints that need a
missing provider will return a clear 503 error until the key is added.

The blueprint generates `JWT_SECRET`, sets `CLIENT_URL`, and wires
`DATABASE_URL` from the managed Postgres database. Those values are required
for the API service to start.

After deploy, verify:

```bash
curl https://agromind-api.onrender.com/api/v1/health
curl https://agromind-ai-service.onrender.com/api/v1/health
```

For the AI service, keep the Render fields separate:

```text
Start Command:
uvicorn app.main:app --host 0.0.0.0 --port $PORT

Health Check Path:
/api/v1/health
```

Do not add `Health Check Path: /api/v1/health` to the start command.

If Render assigns a different API URL, update `mobile/eas.json`:

```json
"EXPO_PUBLIC_API_BASE_URL": "https://your-api-service.onrender.com/api/v1"
```

## 2. AI Model

The Python service currently works with demo fallback when no trained model exists.

For real predictions, deploy this file:

```text
ai-service/models/leaf_disease_model.keras
```

Then set:

```env
ENABLE_DEMO_FALLBACK=false
```

Keep `AI_CLASS_NAMES` in the same order as the model output neurons.

## 3. Mobile App with EAS

From `mobile/`:

```bash
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --platform android --profile preview
```

For Play Store / App Store builds:

```bash
npx eas-cli build --platform android --profile production
npx eas-cli build --platform ios --profile production
```

## Security

Do not deploy or commit local `.env` files. Rotate any secrets that were shared or committed before deploying.

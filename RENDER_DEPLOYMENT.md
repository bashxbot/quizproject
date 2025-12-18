# Deploy to Render (Free Plan)

## Prerequisites
- GitHub account with this repository
- Render account (sign up at render.com)
- Gemini API key from Google AI Studio

## Step 1: Create a GitHub Repository
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/your-username/your-repo.git
git push -u origin main
```

## Step 2: Deploy on Render

1. **Go to render.com** and sign in with GitHub
2. **Click "New +"** → **"Web Service"**
3. **Connect your GitHub repository**
4. **Fill in the deployment details:**
   - **Name:** `coding-quiz-generator`
   - **Environment:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Plan:** Select `Free`

5. **Add Environment Variables:**
   - Click "Advanced" → "Add Environment Variable"
   - Key: `GEMINI_API_KEY`
   - Value: `your-gemini-api-key`
   - Key: `NODE_ENV`
   - Value: `production`

6. **Click "Create Web Service"**

## Step 3: Monitor Deployment
- Render will automatically build and deploy your app
- Watch the logs to ensure everything deploys successfully
- Your app will be live at: `https://coding-quiz-generator.onrender.com`

## Free Plan Details

✅ **Included:**
- 750 free hours per month (enough for 1 service 24/7)
- Automatic GitHub deployments
- Built-in HTTPS/SSL
- Sufficient resources for this app

⚠️ **Limitations:**
- Free services spin down after 15 minutes of inactivity
- No built-in database (your app uses in-memory storage, so this is fine)
- 512MB RAM limit

## Getting Your Gemini API Key

1. Go to **aistudio.google.com**
2. Click **"Create new API key"**
3. Copy the key and add it to Render environment variables

## Manual Deployment Steps (Alternative)

If you want to push manually:

```bash
# Create git repo
git init
git add .
git commit -m "Initial commit"

# Push to GitHub
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/coding-quiz-generator.git
git push -u origin main

# Then connect to Render via their dashboard
```

## Troubleshooting

**App crashes on startup?**
- Check Render logs for errors
- Ensure GEMINI_API_KEY is set
- Verify package.json scripts are correct

**Getting 503 Service Unavailable?**
- Free tier service may be spinning up
- Wait 30-60 seconds and refresh

**Want auto-deploy on every push?**
- It's enabled by default in render.yaml

## Upgrading Later

Switch to paid plan anytime:
- $7+/month for more uptime and resources
- No data loss or migration needed
- Auto-scaling available

## Support

- Render Dashboard: https://dashboard.render.com
- Status: https://status.render.com

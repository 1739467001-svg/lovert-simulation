# AI Model Integration Setup Guide

## 🎯 Overview
Your Lovart application now supports **real AI model integration**. The infrastructure is ready - you just need to add API keys.

## 📦 Installation

First, install the required dependencies:

```bash
npm install replicate openai @google-cloud/aiplatform
```

If you encounter permission errors, run:
```bash
sudo chown -R $(id -u):$(id -g) ~/.npm
npm install replicate openai @google-cloud/aiplatform
```

## 🔑 API Key Configuration

Add your API keys to `.env.local`:

### Option 1: Replicate (Recommended - Easiest Setup)

1. Sign up at https://replicate.com
2. Get your API token from https://replicate.com/account/api-tokens
3. Add to `.env.local`:

```env
REPLICATE_API_TOKEN=r8_your_token_here
```

**Models Available:**
- Nano Banana Pro (Flux 1.1 Pro) - Highest quality
- Flux Schnell - Fast generation

### Option 2: OpenAI DALL-E 3

1. Get API key from https://platform.openai.com/api-keys
2. Add to `.env.local`:

```env
OPENAI_API_KEY=sk-your_key_here
```

**Models Available:**
- GPT Image 1.5 (DALL-E 3) - Creative and detailed

### Option 3: Google Cloud Imagen

1. Set up Google Cloud project
2. Enable Vertex AI API
3. Create service account and download JSON key
4. Add to `.env.local`:

```env
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
```

### Option 4: Alibaba Cloud Tongyi Wanxiang

1. Get credentials from Alibaba Cloud console
2. Add to `.env.local`:

```env
ALIBABA_CLOUD_ACCESS_KEY_ID=your_access_key
ALIBABA_CLOUD_ACCESS_KEY_SECRET=your_secret_key
```

## 🚀 Usage

Once configured, the system will automatically:

1. **Detect available models** based on configured API keys
2. **Route requests** to the appropriate provider
3. **Generate real images** using the selected AI model

### Testing

1. Restart your dev server:
```bash
npm run dev
```

2. Check available models:
```bash
curl http://localhost:3000/api/generate
```

3. Generate an image:
```bash
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{"prompt": "A purple dragon eating pizza", "model": "Nano Banana Pro"}'
```

## 🎨 Agent-Specific Enhancements

The system automatically enhances prompts based on the agent type:

- **Vireo Agent** → Adds "professional logo design, clean, minimalist"
- **Poster Agent** → Adds "poster design, bold typography"
- **IPMan Agent** → Adds "character design, consistent style"
- **Cameron Agent** → Adds "cinematic composition, dramatic lighting"
- **Lumen Agent** → Adds "high quality, detailed, professional"

## 💰 Cost Estimates

- **Replicate Flux Pro**: ~$0.055 per image
- **OpenAI DALL-E 3**: $0.040-$0.080 per image
- **Google Imagen**: ~$0.020 per image

## 🔍 Troubleshooting

### "API token not configured"
- Make sure you've added the correct environment variable to `.env.local`
- Restart your dev server after adding keys

### "Generation failed"
- Check your API key is valid
- Verify you have credits/quota remaining
- Check console logs for detailed error messages

### Module not found errors
- Run `npm install` to install dependencies
- Make sure all packages are in `package.json`

## 📝 Next Steps

1. Add at least one API key to `.env.local`
2. Install dependencies: `npm install replicate openai`
3. Restart server: `npm run dev`
4. Test generation through the UI

The system will automatically use the configured models!

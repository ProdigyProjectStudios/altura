# Deployment Guide

## Platform Options

### 1. Replit (Recommended for Demo)
- Upload project files to new Repl
- Click "Deploy" button in top right
- Automatic HTTPS and domain provided
- Perfect for instant demos

### 2. Vercel (Recommended for Production)
```bash
npm install -g vercel
vercel --prod
```

### 3. Railway
```bash
npm install -g @railway/cli
railway login
railway deploy
```

### 4. Heroku
```bash
git init
git add .
git commit -m "Initial commit"
heroku create your-hotel-app
git push heroku main
```

### 5. Netlify
- Connect GitHub repository
- Build command: `npm run build`
- Publish directory: `dist`

## Environment Variables

Required for full functionality:
- `OPENAI_API_KEY`: For AI chat features (get from OpenAI)
- `DATABASE_URL`: For production database (optional - uses memory storage by default)
- `SESSION_SECRET`: For secure sessions (auto-generated in development)

## Production Checklist

- [ ] Update branding in `shared/branding.ts`
- [ ] Replace hero images with your hotel photos
- [ ] Set production environment variables
- [ ] Test all booking flows
- [ ] Configure custom domain name
- [ ] Set up SSL certificate (automatic on most platforms)
- [ ] Test mobile responsiveness
- [ ] Verify AI chat functionality

## File Structure for Buyers

```
altura/
├── client/          # React frontend
├── server/          # Express backend  
├── shared/          # Shared types & branding
├── drizzle/         # Database migrations
├── package.json     # Dependencies
├── CUSTOMIZATION_GUIDE.md  # Rebranding instructions
└── README.md        # This file
```

## Support

- All code is fully documented
- White-label system makes customization easy
- Ready for immediate deployment
- Production-tested and mobile-optimized

Your hotel booking platform is ready to launch!
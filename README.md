# MoneyWise — Netlify Production Deployment Package

## Included Files
- `index.html` — Main application entry point
- `styles.css` — Dark Mode (default) and Light Mode stylesheet
- `app.js` — Client-side logic, charts, Smart Spend Simulator, Academy, and LocalStorage (`moneywise_final_v1`)
- `favicon.svg` — Custom SVG brand icon
- `netlify.toml` — Netlify build, SPA fallback redirect, and security headers
- `_redirects` — Fallback redirect rule for page refreshes/routes
- `_headers` — Security headers fallback

## Publish on Netlify (Drag & Drop — Fastest)
1. Go to **https://app.netlify.com/drop** (or open **Sites** in your Netlify dashboard).
2. Drag and drop this **extracted folder** (the folder containing `index.html` and `netlify.toml`) onto the drop zone.
3. Wait for Netlify to finish deploying.
4. Open the generated `https://<site-name>.netlify.app` link and test:
   - Onboarding / Demo Data
   - Add / Edit / Delete transactions + page refresh (`localStorage`)
   - Dark / Light mode toggle + page refresh
   - Smart Spend Simulator & Academy

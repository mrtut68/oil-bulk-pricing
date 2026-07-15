# Publish BULK OIL PRICING for Your Team

This app is a static website — no server or database required. Once published, anyone with the link can open it in a browser.

**Note:** Each user’s grade costs and customer list are saved in their own browser (localStorage). The link shares the app, not your data.

---

## Option 1: Netlify Drop (easiest — no coding)

1. Open **[https://app.netlify.com/drop](https://app.netlify.com/drop)** in your browser.
2. Sign up for a free Netlify account if prompted.
3. Drag the entire `oil-bulk-pricing` folder onto the page.
4. Netlify gives you a URL like `https://random-name-123.netlify.app`.
5. In **Site settings → Domain management**, click **Options → Edit site name** to pick something readable, e.g. `yourcompany-oil-pricing.netlify.app`.

Share that URL with your team.

**To update later:** drag the folder onto Netlify again, or connect a GitHub repo in the Netlify dashboard.

---

## Option 2: GitHub Pages (free, good for ongoing updates)

1. Create a new repository on [GitHub](https://github.com/new) (e.g. `oil-bulk-pricing`).
2. Upload all files from this folder to the repo (or push with Git).
3. In the repo, go to **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **GitHub Actions**.
5. Push to the `main` branch — the included workflow deploys automatically.

Your site will be at: `https://<your-username>.github.io/oil-bulk-pricing/`

---

## Option 3: Share on your office network (local only)

If you only need coworkers on the same network:

1. Install [Python](https://www.python.org/downloads/) if needed.
2. Open a terminal in this folder and run:

   ```powershell
   python -m http.server 8080
   ```

3. Find your PC’s IP address (`ipconfig` on Windows).
4. Others visit: `http://<your-ip>:8080`

Your PC must stay on and the command must keep running. This does **not** work from home or outside your network unless IT opens the firewall.

---

## Option 4: Microsoft / company hosting

If your company uses **Azure Static Web Apps**, **AWS S3 + CloudFront**, or **SharePoint**, upload these files:

- `index.html`
- `app.js`
- `styles.css`
- `sample-customers.csv` (optional)

Point the host’s document root at the folder containing `index.html`.

---

## After publishing

1. Open the live URL and confirm grade costs and import work.
2. Bookmark the link for your team.
3. Use **Export CSV** to save pricing sheets — data is not stored on a central server.

# Azlan's Junction — Website

Official website of **Azlan's Junction**, a homemade ready-to-cook food brand ("Good Food. Great Memories."). Customers browse the menu, fill a cart and send their order to the business on WhatsApp. The owner manages products, prices, photos and categories from a private admin panel — no code editing required.

- Public site: `https://azlansjunction.com` (also `https://www.azlansjunction.com`)
- Admin panel: `https://azlansjunction.com/admin/`

---

## Table of contents

1. [Project overview](#1-project-overview)
2. [Business and website description](#2-business-and-website-description)
3. [Features](#3-features)
4. [Technology stack](#4-technology-stack)
5. [Folder structure](#5-folder-structure)
6. [Public website sections](#6-public-website-sections)
7. [Menu and product data](#7-menu-and-product-data)
8. [Product images](#8-product-images)
9. [Cart](#9-cart)
10. [WhatsApp ordering workflow](#10-whatsapp-ordering-workflow)
11. [Contact and communication](#11-contact-and-communication)
12. [Admin panel overview](#12-admin-panel-overview)
13. [Admin authentication and access control](#13-admin-authentication-and-access-control)
14. [Managing products and prices](#14-managing-products-and-prices)
15. [Uploading product images](#15-uploading-product-images)
16. [Data storage and persistence architecture](#16-data-storage-and-persistence-architecture)
17. [Configuration and external services](#17-configuration-and-external-services)
18. [Running the website locally](#18-running-the-website-locally)
19. [Deploying through GitHub](#19-deploying-through-github)
20. [Required CMS / backend setup](#20-required-cms--backend-setup)
21. [Connecting the custom domain](#21-connecting-the-custom-domain)
22. [SEO and Google Search Console](#22-seo-and-google-search-console)
23. [Testing](#23-testing)
24. [Troubleshooting](#24-troubleshooting)
25. [Maintenance guide for the owner](#25-maintenance-guide-for-the-owner)
26. [Known limitations](#26-known-limitations)

---

## 1. Project overview

A fast, static, mobile-first website. There is no server code, database or build step. All pages are plain HTML/CSS/JavaScript files, and all menu content lives in two small data files that the admin panel edits through GitHub. Every save is a Git commit, so the site has a full history and can always be rolled back.

## 2. Business and website description

Azlan's Junction sells marinated and ready-to-cook chicken, kababs, kitchen-prepped cuts, sauces, frozen parathas, vegetable cuts and pasta. Orders are placed through WhatsApp (`+92 316 5289944`); delivery charges are quoted separately. The design is a luxury black-and-gold theme built around a road/junction motif.

## 3. Features

**Customers**
- Full menu grouped in categories, with category quick-links, product photos, prices and units
- Cart: add, increase/decrease, remove, clear, live subtotal
- Checkout form (name, phone, address, delivery date/time, notes) with validation
- One-tap order on WhatsApp with a complete, formatted message
- Contact form that prepares a WhatsApp or email message
- Fully responsive (320 px phones to wide desktops), accessible navigation

**Owner (admin panel)**
- Edit prices, names, descriptions and units
- Upload or replace product photos
- Add, edit, hide and delete products
- Mark products Available / Sold Out
- Add, rename, reorder and hide categories

## 4. Technology stack

| Layer | Technology |
|---|---|
| Public site | HTML5, CSS3, vanilla JavaScript (no framework, no build) |
| Menu data | Plain script files `data/*.js` |
| Admin panel | [Decap CMS](https://decapcms.org) 3.19.0 (loaded from unpkg, version-pinned) |
| Admin login & storage | GitHub (OAuth login, content stored in the repository) |
| Hosting | Netlify (deploys from GitHub) — see [section 19](#19-deploying-through-github) |
| Ordering | WhatsApp click-to-chat (`wa.me`) |

## 5. Folder structure

```
/
├── index.html            Public single-page site
├── style.css             All styles (design tokens at the top)
├── script.js             Menu rendering, cart, ordering, forms, UI
├── 404.html              Not-found page
├── favicon.ico
├── robots.txt            Crawler rules (admin is excluded)
├── sitemap.xml           Sitemap for Google
├── netlify.toml          Hosting config: www redirect, headers, caching
├── .nojekyll             Lets GitHub Pages serve every file as-is
├── .gitignore
├── admin/
│   ├── index.html        Admin panel entry (loads Decap CMS)
│   └── config.yml        Admin configuration: repo, fields, collections
├── data/
│   ├── categories.js     Menu sections
│   └── menu.js           All products
└── assets/
    ├── food/             Product photos (+ placeholder.svg)
    ├── images/           Social-sharing image
    └── logo/             Logo and favicon sizes
```

## 6. Public website sections

Home (hero) · About · Menu (with category quick-links) · How It Works · Pre-Order / Checkout · Contact · Footer. A slide-in **cart drawer** is available from the header on every screen size, and a full-screen **mobile menu** replaces the navigation bar on small screens.

## 7. Menu and product data

The menu is stored in two files that are loaded directly by `index.html` as scripts (no network request is made by the page code, so the menu loads on any host and even when the file is opened from a folder). Both files have the form:

```js
window.AZLAN_DATA = Object.assign(window.AZLAN_DATA || {}, { ... JSON ... });
```

**`data/categories.js`** — `categories`: ordered list of sections

| Field | Meaning |
|---|---|
| `id` | Stable key (lowercase, dashes), referenced by products |
| `title` | Short name used on the quick-link buttons and section label |
| `heading` | Large heading above the products |
| `subtitle` | Optional line under the heading |
| `note` | Optional small print under the products |
| `visible` | `false` hides the whole section |

**`data/menu.js`** — `items`: list of products

| Field | Meaning |
|---|---|
| `id` | Unique key, generated automatically for new products — never change |
| `name`, `description` | Shown on the card |
| `category` | A category `id` |
| `price` | Whole rupees (number) |
| `unit` | e.g. `per Kg`, `6pc`, `245ml`, `½ Kg`, `single serving` |
| `image` | Path to the photo, e.g. `/assets/food/lacha-paratha.jpg` |
| `available` | `false` shows the card as **Sold Out** and blocks ordering |
| `visible` | `false` removes the product from the site |

Rules applied by the site: products appear in file order within their category; a product pointing to a missing category is shown in a catch-all "More from the Junction" section instead of disappearing; a category with no visible products is not shown; the product counter on the About section updates automatically.

**Normally you never edit these files by hand** — use the admin panel.

## 8. Product images

- Photos live in `assets/food/`. Display ratio is 4:3; use landscape or square photos about 1000 px wide, under ~300 KB (JPEG).
- Every one of the 35 products has its own photograph (all photos were supplied by the business and cropped to 4:3 at 1000 × 750 px, JPEG, about 100–250 KB each). File names are descriptive, e.g. `chicken-malai-boti.jpg`, `shami-kabab-beef.jpg`.
- `assets/food/placeholder.svg` is the branded fallback used automatically for a new product that has no photo yet, or if a photo path is ever wrong.
- If an image path is broken, the card automatically falls back to the placeholder.
- Every image has alt text generated from the product name.

## 9. Cart

The cart lives in the visitor's browser memory for the visit (it is intentionally not stored, so stale prices can never be carried over after a price change).

- **Add to Order** on any available product; sold-out products cannot be added
- Increase / decrease quantity (maximum 99 per product); decreasing to 0 removes the item
- **Remove** a line, **Clear cart**, empty-cart message, item-count badge in the header
- Subtotal and line totals are computed from the live menu data
- **Place Order** in the cart drawer scrolls to the checkout form

## 10. WhatsApp ordering workflow

1. Customer adds items to the cart and opens **Place Order**.
2. Customer enters name, phone, delivery address, delivery date/time and optional notes.
3. On **Place Order on WhatsApp**, the site validates the form and opens `https://wa.me/923165289944?text=…` with the order pre-filled (properly URL-encoded).
4. **The customer must press Send in WhatsApp.** The site never claims an order is received; it shows a recap and an "Open WhatsApp Again" button in case the browser blocked the pop-up.

Message layout:

```
*AZLAN'S JUNCTION — NEW ORDER*

*Customer Name:* …
*Customer Phone:* …
*Delivery Address:* …

*Order Details:*
1. Product name [unit]
    2 x Rs. 1,699 = Rs. 3,398
…
*Subtotal:* Rs. …
*Delivery Charges:* Separate
*Total Food Amount:* Rs. …

*Preferred Delivery:* date at time
*Customer Notes:* …
```

The business number is set in `script.js` (`WHATSAPP_NUMBER`, international format without `+`) and in the contact links of `index.html`.

## 11. Contact and communication

- WhatsApp: `+92 316 5289944` · Email: `azlansjunction@gmail.com`
- Instagram: `https://www.instagram.com/azlansjunction`
- TikTok: `https://www.tiktok.com/@azlans.junction`
- Facebook: `https://www.facebook.com/profile.php?id=61594274512227`
- **Contact form:** a static site has no mail server, so the form opens **WhatsApp** or the visitor's **email app** with the message prepared (two buttons). It is delivered only when the visitor presses Send there, and the page says so. To receive form submissions on a server instead, Netlify Forms can be added later.

## 12. Admin panel overview

`/admin/` opens Decap CMS with two sections under **Menu**:

- **Products** — every product with its fields (see section 7)
- **Categories** — menu sections

After editing, press **Publish → Publish now**. The change is saved to the repository; the host rebuilds and the public site shows it within about a minute, for every visitor on every device.

## 13. Admin authentication and access control

- Login is **GitHub OAuth**. No password, key or token exists in any file of this project.
- Only GitHub accounts with **write access to the repository** can save changes. Everyone else — including anyone who finds `/admin/` — can see the login screen but cannot log in or edit.
- There is no public registration. Access is granted by adding a person as a **collaborator** of the repository (Settings → Collaborators) and revoked by removing them.
- Recommended: keep the repository **private**, and enable two-factor authentication on the owner's and client's GitHub accounts.
- `/admin/` is excluded from search engines (`robots.txt`, `noindex`, `X-Robots-Tag`) and is never cached.

## 14. Managing products and prices

1. Go to `https://azlansjunction.com/admin/` → **Login with GitHub**.
2. Open **Menu → Products**.
3. Click a product to expand it. Change **Price**, **Name**, **Description**, **Unit**, **Category**, or the **Available** / **Show on website** switches.
4. **Add product** creates a new entry (the ID is generated automatically). Click the **×** on a product to delete it permanently; prefer turning off *Show on website* to hide it temporarily.
5. Press **Publish → Publish now** (top right). Wait about a minute, then refresh the website.

**Categories:** open **Menu → Categories** to rename, reorder (drag the handle), hide or add sections. When adding a category use a lowercase ID with dashes (e.g. `frozen-snacks`) and never change the ID of an existing category.

## 15. Uploading product images

In a product, click **Choose an image** (or **Choose different image**) → **Upload** → select the photo → **Choose selected** → **Publish**. The file is committed to `assets/food/` and linked automatically. If you replace a photo using the same file name, browsers re-check it on every visit, so the new one appears after the rebuild.

## 16. Data storage and persistence architecture

```
Client's browser ──► /admin (Decap CMS) ──► GitHub API (as the logged-in user)
                                              │  commit to main
                                              ▼
                                     GitHub repository  ◄── source of truth + history
                                              │  webhook
                                              ▼
                                     Netlify build/deploy ──► public website (CDN)
```

Persistent storage is the Git repository itself. Nothing depends on browser storage, and nothing is lost on refresh or when switching device. Roll back any mistake from the repository's commit history.

## 17. Configuration and external services

There are **no environment variables** in the website. Configuration is limited to:

| Where | Setting | Purpose |
|---|---|---|
| `admin/config.yml` | `backend.repo` | `owner/repository` of this project (**must be set**) |
| `admin/config.yml` | `backend.branch` | Branch to save to (`main`) |
| `script.js` (top) | `WHATSAPP_NUMBER`, `BUSINESS_EMAIL` | Ordering and contact |
| Netlify → OAuth | GitHub OAuth App **Client ID / Secret** | Lets the admin log in with GitHub. Stored only in Netlify and GitHub — never in this repository |

External services used: GitHub (code, login, storage), Netlify (hosting, OAuth broker), unpkg (serves the Decap CMS script to the admin page), Google Fonts and Font Awesome CDN (public site fonts and icons).

## 18. Running the website locally

The public site needs no tools, but serving it from a small web server is best:

```bash
python3 -m http.server 8000      # run inside the project folder
# open http://localhost:8000
```

Opening `index.html` directly from the folder also works, including the menu.

**Testing the admin locally** (changes are written to your local files, no GitHub login):

```bash
npx decap-server                 # terminal 1, inside the project folder
python3 -m http.server 8000      # terminal 2
# open http://localhost:8000/admin/ and click Login
```

## 19. Deploying through GitHub

**Recommended architecture: GitHub (code) → Netlify (hosting).**

Why not GitHub Pages alone? GitHub Pages serves static files perfectly and the public site works there unchanged, but the admin's GitHub login needs a small server-side step (exchanging a secret for a login token) that a static host cannot run. Netlify provides that step for free and also supplies the `www` redirect, security headers and HTTPS, so the simplest reliable setup is to keep the code on GitHub and let Netlify publish it.

Steps:
1. Create a (private) GitHub repository and upload **the contents of this folder** so that `index.html` sits at the repository root.
2. In Netlify: **Add new site → Import an existing project → GitHub →** select the repository. Build command: *(empty)*. Publish directory: `.` (a dot). Deploy.
3. Edit `admin/config.yml` and set `repo:` to `your-username/your-repository` (commit).
4. Complete [section 20](#20-required-cms--backend-setup) and [section 21](#21-connecting-the-custom-domain).

Every commit to `main` (including admin saves) redeploys automatically.

*Alternative (public site only on GitHub Pages):* Settings → Pages → Deploy from branch `main` / root. All paths are relative, so it works at `https://user.github.io/repository/`. The admin then needs a separate OAuth service (set `base_url` in `admin/config.yml` to your own Decap-compatible OAuth proxy), which is why Netlify is recommended.

## 20. Required CMS / backend setup

One time, about 10 minutes:

1. **GitHub OAuth App** — GitHub → Settings → Developer settings → OAuth Apps → *New*. Homepage URL `https://azlansjunction.com`; Authorization callback URL `https://api.netlify.com/auth/done`. Copy the **Client ID** and generate a **Client Secret**.
2. **Netlify** — your site → *Site configuration → Access & security → OAuth* → *Install provider* → **GitHub** → paste the Client ID and Secret. (Menu names may vary slightly as Netlify updates its interface.)
3. **Collaborator** — the client creates their own GitHub account; add them under the repository's *Settings → Collaborators* with **Write** access.
4. Open `/admin/`, click **Login with GitHub**, authorize, and make a test price change.

## 21. Connecting the custom domain

1. Netlify → *Domain management → Add a domain* → `azlansjunction.com`; set it as the **primary** domain and add `www.azlansjunction.com` too.
2. At the domain registrar either point the nameservers to Netlify, or add the DNS records Netlify displays (an `A`/ALIAS record for the root domain and a `CNAME` for `www`).
3. Wait for DNS (minutes to a few hours), then enable HTTPS (*Provision certificate*). `netlify.toml` redirects `www` → `https://azlansjunction.com`.

## 22. SEO and Google Search Console

Included: page title and meta description, canonical URL, Open Graph and Twitter tags, favicon set, image alt text, `sitemap.xml`, `robots.txt`, and `FoodEstablishment` structured data (name, URL, logo, contact, social profiles, price range, cuisine).

1. Go to [Google Search Console](https://search.google.com/search-console) → *Add property* → **Domain** `azlansjunction.com` (verify with the DNS TXT record) or *URL prefix* `https://azlansjunction.com`.
2. *Sitemaps* → submit `https://azlansjunction.com/sitemap.xml`.
3. *URL Inspection* → request indexing for the home page.
4. Optional: create a Google Business Profile and test the structured data with Google's Rich Results Test.

Indexing and ranking are decided by Google; nothing here can guarantee them. If the price range changes a lot, update `priceRange` in the JSON-LD block of `index.html`.

## 23. Testing

Manual acceptance test (run after any deployment):

- **Menu:** all categories and products appear; prices/units match the printed menu; no broken images; browser console shows no errors.
- **Cart:** add several products; change quantities; remove one; clear; empty-cart state; sold-out product cannot be added.
- **Order:** complete the form; press *Place Order on WhatsApp*; confirm WhatsApp opens addressed to `+92 316 5289944` with the full message; **send it from a real phone once** to confirm delivery.
- **Contact:** WhatsApp, email, Instagram, TikTok and Facebook links open the correct places; the contact form opens WhatsApp and the email app with the text prepared.
- **Navigation:** every header/footer link and category button scrolls to the right place; the mobile menu opens and closes.
- **Admin:** log in; change a price; Publish; after ~1 minute confirm the new price on the site from another device; upload a photo; mark a product Sold Out; log out.
- **Devices:** repeat on a phone (portrait) and a laptop; there must be no sideways scrolling.

## 24. Troubleshooting

| Problem | What to check |
|---|---|
| "We couldn't load the menu" | Open the browser console (F12). The message names the cause. Confirm `data/categories.js` and `data/menu.js` exist and that `index.html` loads them *before* `script.js`. If an admin edit was made by hand, the file must still begin with `window.AZLAN_DATA = Object.assign(…` and end with `);`. Restore the last good version from the repository history. |
| Menu/prices not updating after Publish | Wait ~1–2 minutes; check Netlify → *Deploys* for a running/failed deploy; hard-refresh (Ctrl+F5). |
| Admin login fails or loops | Confirm the Netlify GitHub OAuth provider is installed with the correct Client ID/Secret, the OAuth App callback is `https://api.netlify.com/auth/done`, and the user has **Write** access to the repo. |
| Admin shows "Failed to load entries" / repo not found | `repo:` in `admin/config.yml` must exactly match `owner/repository`, and `branch` must exist. |
| New photo not showing | Wait for the deploy, hard-refresh; check the file is in `assets/food/` and the product's image field points to it. |
| A product disappeared | Check *Show on website* is on and its category still exists. |
| WhatsApp doesn't open | Allow pop-ups for the site, or use the "Open WhatsApp Again" link; on desktop WhatsApp Web/Desktop must be installed or logged in. |
| Page looks unstyled / no icons | Fonts and icons load from CDNs; check the visitor's internet connection or content blockers. |
| `www` doesn't redirect | Add `www.azlansjunction.com` as a domain alias in Netlify and wait for DNS. |

## 25. Maintenance guide for the owner

- **Price or availability change:** use the admin panel (section 14). Sold-out items stay visible but cannot be ordered.
- **Seasonal vegetable prices:** edit the Kitchen Cuts prices; the category note "Prices may vary due to fluctuating rates of vegetables" is editable under Categories.
- **Backups and undo:** every change is a commit in the repository (*Commits* page → *Revert*). Downloading the repository as a ZIP gives a full backup.
- **Access:** add/remove collaborators in GitHub; remove anyone who leaves the business. Keep 2-factor authentication on.
- **Changing the WhatsApp number or email:** update `WHATSAPP_NUMBER` / `BUSINESS_EMAIL` in `script.js` and the contact links and JSON-LD in `index.html`.
- **Updating Decap CMS:** the admin pins one version in `admin/index.html`; upgrade deliberately and re-test the admin after changing it.
- **Business details:** location and contact text are in the Contact section of `index.html`; add real opening hours there once confirmed.

## 26. Known limitations

- Orders are sent as WhatsApp messages; there is no order database, online payment or automatic order confirmation. Delivery charges are agreed on WhatsApp.
- The contact form relies on the visitor's WhatsApp/email app (see section 11).
- The admin panel requires GitHub accounts and is most comfortable on a tablet or computer (it also works on a phone).
- Price changes go live after the host rebuilds (about a minute), not instantly.

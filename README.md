# Tiermisu · Tiramisu website

Single-page website for Tiermisu, a tiramisu business (Classic, Matcha Blueberry and Biscoff; halal and alcohol free).

It is plain HTML, CSS and JavaScript with no framework and no platform-specific code, so it works on any host or ecommerce platform.

## What's in the repo

| Path | What it is |
| --- | --- |
| `index.html` | The finished site as **one self-contained file** (styles, script and photos built in). Upload or paste this anywhere. Generated, don't edit by hand. |
| `src/js/config.js` | **The file you edit**: brand name, currency, flavours, prices, photos, sizes, and how orders are placed. |
| `src/index.html` | Page markup and text. |
| `src/css/strata.css` | Styles. |
| `src/js/strata.js` | Animations and the "Build your box" order builder. |
| `src/images/` | Product photos, and the `layer-*.webp` cut-outs used by the scroll animation. |
| `share.jpg` | The picture people see when a link to the site is shared (WhatsApp, Instagram, Facebook). |
| `tools/cut_layers.py` | Remakes those cut-outs from the photos in `tools/layer-photos/`. |
| `tools/draw_tub.py` | Redraws the tub, cover and label in the scroll animation from their real sizes in cm. |
| `build.mjs` | Rebuilds `index.html` from `src/`. |
| `google-sheet/` | Google Apps Script, orders dashboard and setup steps for receiving orders in your own Google Sheet. |
| `CNAME` | The site's web address on GitHub Pages (`tiermisu.co.uk`). Change it here and in Settings → Pages if the main domain changes. |
| `EMBEDDING.md` | How to put the site on Shopify, WooCommerce, Wix, Squarespace, BigCommerce, or any static host. |

## Editing

1. Change `src/js/config.js` (menu, prices, ordering) or the other files in `src/`.
2. Preview by opening `src/index.html` in a browser.
3. Run `node build.mjs` (Node 18 or newer, nothing to install) to regenerate `index.html`.

### Showing or hiding prices

`showPrices` in `src/js/config.js` is `false` while the prices are being decided: the page shows no prices, and orders arrive with "To be confirmed" as the total. Set the final prices, change it to `true`, and rebuild.

### The flavour screens

Each flavour has its own full screen that slides in sideways while its layers drop in, from Scroll Shop Kit's horizontal format. The same picture is used on its menu card. In `src/js/config.js` set `color` (the screen), `ink` (its text), `word` (the big word behind) and `layers` (what is stacked, from the bottom up). To use a photo instead, set `layers` to `[]` and put the photo in `img`.

### Allergens

Set `allergens` on each flavour in `src/js/config.js`, for example `"milk, egg, wheat"`, and rebuild. It then shows on the menu card and in the questions near the bottom of the page. Nothing shows while it is empty. Check it against the recipe and every packet, and keep it the same as the tub label.

## How customers order

Orders are taken Monday to Wednesday (UK time) for Saturday collection, or free Saturday delivery within Diss. The days, time slots and delivery area are `schedule` and `delivery` in `src/js/config.js`; a single week can be closed from the orders dashboard.

Set `order.mode` in `src/js/config.js`:

- `"sheet"` (set now): customers add their name, contact and collection time on the page, and the order goes straight into your Google Sheet, with an email to you. You manage orders from a phone-friendly dashboard, and confirming an order sends the customer a Monzo payment link. Follow `google-sheet/SETUP.md`, then paste the web app URL into `sheetUrl`. Until `sheetUrl` is filled in, the button behaves like `"copy"`.
- `"copy"`: the button copies the order text so the customer can paste it into a DM.
- `"link"`: the button sends the customer to your shop's product or cart page for the chosen flavour and size (set `buyUrl` on each flavour). This is how you connect the site to whatever ecommerce platform you use.
- `"message"`: the button opens WhatsApp, email or similar with the order pre-written (set `messageUrl`).

See `EMBEDDING.md` for example product and cart URLs on each platform.

## Newsletter signup

The footer has an email signup that sends people to the "Tiermisu newsletter" group in MailerLite (form "Tiermisu website signup", with double opt-in, so each person confirms by email). There is no backend and no API key in the page: the email is posted straight to the MailerLite form's subscribe URL, set in `newsletter.formUrl` in `src/js/config.js`. To use another provider, put its form URL there and its email field name in `emailField`. Leave `formUrl` empty to hide the signup.

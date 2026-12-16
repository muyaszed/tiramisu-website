# Using the site on any platform

There are three ways to use the site. Pick whichever your platform supports.

## 1. Host it as its own page (simplest)

Upload `index.html` to any static host: GitHub Pages (Settings → Pages → deploy from `main`), Netlify, Cloudflare Pages or Vercel. Point your domain or a subdomain at it and link to your shop from it, or the other way round.

## 2. Embed it in an existing store page with an iframe

Host it as in option 1, then paste this into a custom HTML block on your platform. The iframe keeps the site's styles and your theme's styles from clashing.

```html
<iframe src="https://YOUR-HOST/index.html" title="Tiermisu tiramisu"
        style="width:100%;height:100vh;border:0;display:block" loading="lazy"></iframe>
```

| Platform | Where to paste it |
| --- | --- |
| Shopify | Online Store → Themes → Customize → add a **Custom Liquid** section, or a page using a custom template. |
| WooCommerce / WordPress | Page editor → **Custom HTML** block. |
| Wix | Add → Embed Code → **Embed HTML** (choose "Code"). |
| Squarespace | Add a **Code** block. |
| BigCommerce | Page Builder → **HTML** widget, or Web Pages → raw HTML page. |
| Square Online, Ecwid, others | Any "custom code", "embed" or "HTML" block. |

## 3. Paste the whole file as a page

Some platforms let a page use your own full HTML (for example a Shopify page template, a WordPress page template, or a BigCommerce raw HTML page). Paste the contents of `index.html` there. It is fully self-contained, about 900 KB because the photos are built in. To make it lighter, upload the photos in `src/images/` to your platform's file library, put their full URLs in `src/js/config.js`, and rebuild.

## Connecting the order button to your shop

In `src/js/config.js` set `order.mode` to `"link"` and give each flavour a `buyUrl`, either one URL or one per size. `{qty}` is replaced with the chosen quantity. Examples:

| Platform | Example URL that adds to cart or opens checkout |
| --- | --- |
| Shopify | `https://YOUR-STORE/cart/VARIANT_ID:{qty}` (goes straight to checkout with that variant) |
| WooCommerce | `https://YOUR-SITE/?add-to-cart=PRODUCT_ID&quantity={qty}` |
| BigCommerce | `https://YOUR-STORE/cart.php?action=add&product_id=PRODUCT_ID&qty={qty}` |
| Any platform | The product page URL, e.g. `https://YOUR-STORE/products/pistachio-tiramisu` |

```js
{ name: "Pistachio", ..., buyUrl: {
    "Solo slice": "https://YOUR-STORE/cart/111:{qty}",
    "Duo box":    "https://YOUR-STORE/cart/222:{qty}",
    "Party tray": "https://YOUR-STORE/cart/333:{qty}"
} }
```

Check each platform's current docs for the exact cart URL format, since they change. If a flavour has no `buyUrl`, the button falls back to copying the order text. The button opens the shop link in the full browser window, even when the site is inside an iframe.

Run `node build.mjs` after editing, then re-upload `index.html`.

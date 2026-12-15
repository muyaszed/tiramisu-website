/* ==========================================================
   STRATA site settings. This is the only file you need to edit
   to change the menu, prices, currency or how orders are placed.
   ========================================================== */
window.STRATA_CONFIG = {
  brand: "STRATA",
  currencySymbol: "£",

  /* How the "Copy my order" button works:
     "copy"    copies the order text so the customer can paste it in a DM (default).
     "link"    sends the customer to your shop's product or cart page, using each
               flavour's buyUrl below. Works with any ecommerce platform.
     "message" opens a chat or email with the order already written, using
               messageUrl below. {text} is replaced with the order. */
  order: {
    mode: "copy",
    messageUrl: "",          /* e.g. "https://wa.me/447700900000?text={text}" or "mailto:hello@example.com?subject=Order&body={text}" */
    buttonLabel: ""          /* leave empty for the default label of each mode */
  },

  /* Prices are for one Solo slice. Image paths are relative to the page,
     or use full URLs from your platform's file/media library.
     buyUrl (for order.mode "link") can be one URL for the flavour, or one per
     size, e.g. { "Solo slice": "https://shop.example.com/products/classic?variant=1",
                   "Duo box": "...", "Party tray": "..." }.
     {qty} in a URL is replaced with the chosen quantity. */
  flavours: [
  {
    "name": "Classic",
    "tag": "The original",
    "price": 7.5,
    "img": "images/classic.jpg",
    "alt": "Classic tiramisu slice with cocoa dusting",
    "text": "Espresso soaked sponge, vanilla mascarpone, and a proper snowfall of cocoa. The one everything else is measured against.",
    "buyUrl": ""
  },
  {
    "name": "Pistachio",
    "tag": "The bestseller",
    "price": 8.5,
    "img": "images/pistachio.jpg",
    "alt": "Pistachio tiramisu topped with chopped pistachios",
    "text": "Pistachio mascarpone over espresso sponge, finished with crushed pistachios. Rich, nutty, and gone first most nights.",
    "buyUrl": ""
  },
  {
    "name": "Matcha",
    "tag": "The calm one",
    "price": 8.0,
    "img": "images/matcha.jpg",
    "alt": "Matcha tiramisu dusted bright green",
    "text": "Ceremonial grade matcha dusted thick over soft vanilla cream. Earthy, gentle, and dangerously easy to finish.",
    "buyUrl": ""
  },
  {
    "name": "Biscoff",
    "tag": "The crowd pleaser",
    "price": 8.5,
    "img": "images/biscoff.jpg",
    "alt": "Biscoff tiramisu with caramel biscuit layers",
    "text": "Caramel biscuit layers, Biscoff cream, and crumbs on top. Tastes like the biscuit tin and a coffee shop had a baby.",
    "buyUrl": ""
  }
],

  /* mult is the price multiplier of a Solo slice. */
  sizes: [
  {
    "name": "Solo slice",
    "mult": 1.0,
    "note": "for one"
  },
  {
    "name": "Duo box",
    "mult": 1.9,
    "note": "two slices"
  },
  {
    "name": "Party tray",
    "mult": 6.5,
    "note": "serves 8 to 10"
  }
]
};

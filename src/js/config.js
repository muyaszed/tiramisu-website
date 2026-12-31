/* ==========================================================
   Tiermisu site settings. This is the only file you need to edit
   to change the menu, prices, currency or how orders are placed.
   ========================================================== */
window.STRATA_CONFIG = {
  brand: "Tiermisu",        /* used in the order message and the © line */
  currencySymbol: "£",

  /* false hides every price on the page, and orders arrive with "To be confirmed"
     as the total. Set to true once the prices below are final. */
  showPrices: false,

  /* How the "Copy my order" button works:
     "copy"    copies the order text so the customer can paste it in a DM (default).
     "link"    sends the customer to your shop's product or cart page, using each
               flavour's buyUrl below. Works with any ecommerce platform.
     "message" opens a chat or email with the order already written, using
               messageUrl below. {text} is replaced with the order.
     "sheet"   takes the customer's name, contact and collection time on the page
               and sends the order straight to your Google Sheet, using sheetUrl
               below. Setup steps: google-sheet/SETUP.md. Until sheetUrl is set,
               the button falls back to "copy". */
  order: {
    mode: "sheet",
    messageUrl: "",          /* e.g. "https://wa.me/447700900000?text={text}" or "mailto:hello@example.com?subject=Order&body={text}" */
    sheetUrl: "https://script.google.com/macros/s/AKfycbzY3bDI390-rY1DOtsJITZt6_qqIjNoNFlNFXTv6sPLxs9E56ywIXV5aInh-MyDkbzw/exec",  /* your Google Apps Script web app URL, e.g. "https://script.google.com/macros/s/AKfy.../exec" */
    buttonLabel: ""          /* leave empty for the default label of each mode */
  },

  /* Newsletter signup in the footer. formUrl is where the email is posted.
     MailerLite (current): your embedded form's subscribe URL, from the form's
     HTML code in MailerLite (Forms > Embedded forms > Overview > HTML), the
     action="..." of the <form>. Any other provider works too: put its form
     URL here and its email field name in emailField. Leave formUrl empty to
     hide the signup. */
  newsletter: {
    formUrl: "https://assets.mailerlite.com/jsonp/2874441/forms/207108247383967230/subscribe",
    emailField: "fields[email]",
    extraFields: { "ml-submit": "1", "anticsrf": "true" },
    /* reCAPTCHA site key, needed when reCAPTCHA is ticked in the MailerLite form's
       settings: copy data-sitekey="..." from the form's HTML code. Empty = no tick box. */
    recaptchaSiteKey: "6Lf1KHQUAAAAAFNKEX1hdSWCS3mRMv4FlFaNslaD",
    heading: "Hear about the monthly special first",
    /* Wording while the countdown is showing (before orders open) */
    launchHeading: "Be one of the first 30 on the list",
    launchNote: "The first 30 subscribers get early access to the Founders\u2019 Box: 3 tiramisu tubs for \u00a320, before orders open to everyone. Unsubscribe any time.",
    /* Used instead of launchNote while showPrices is false */
    launchNoteNoPrices: "The first 30 subscribers get early access to the Founders\u2019 Box: 3 tiramisu tubs, before orders open to everyone. Unsubscribe any time.",
    thanks: "Almost there. Check your inbox and tap the link to confirm."
  },

  /* When orders are taken. Days are Mon Tue Wed Thu Fri Sat Sun, in UK time.
     Outside orderDays the order box says when the next window opens. To skip a
     whole week, close it from your orders dashboard (needs order.mode "sheet").
     If you change the days, change ORDER_DAYS and COLLECTION_DAY in Code.gs too. */
  schedule: {
    orderDays: ["Mon", "Tue", "Wed"],
    opensFrom: "2027-01-18",   /* no orders before this day; your dashboard can change it */
    collectionDay: "Sat",
    slots: ["10am to 12pm", "12pm to 2pm", "2pm to 4pm"]   /* collection and delivery times */
  },

  /* Saturday delivery. The customer's postcode is looked up on postcodes.io:
     inside the town (its parish is "town") delivery costs townFee. With radiusMiles
     above 0, places within that distance of the centre point also get delivery, for
     nearbyFee. Everyone else is asked to choose collection. */
  delivery: {
    enabled: true,
    town: "Diss",
    radiusMiles: 0,                         /* 0: Diss only for now. e.g. 2 to add 2 miles around */
    centre: { lat: 52.3766, lng: 1.1086 },  /* Diss Market Place */
    townFee: 0,                             /* free within Diss */
    nearbyFee: 0                            /* e.g. 2.5 for £2.50, outside Diss but within radiusMiles */
  },

  /* Prices are for one tub. Image paths are relative to the page,
     or use full URLs from your platform's file/media library.
     buyUrl (for order.mode "link") can be one URL for the flavour, or one per
     size, e.g. { "Individual tub": "https://shop.example.com/products/classic?variant=1" }.
     {qty} in a URL is replaced with the chosen quantity.
     allergens: what each flavour contains, e.g. "milk, egg, wheat". Check it against
     your recipe and every packet, and keep it the same as the tub label. It shows on
     the menu card and in the questions at the bottom. While it is empty, nothing shows.

     Each flavour also has its own full screen, which slides in sideways:
     color:  the colour of that screen, ink: its text colour, word: the big word behind.
     layers: what is stacked, from the bottom up. Drawn from the layer photos:
             "fingers" (coffee-soaked), "biscuits" (caramel), "cream", "cream-biscoff",
             "blueberry" (compote), and on top "cocoa", "matcha" or "crumbs".
     img:    a photo to use instead. It is only used when layers is empty: []. */
  flavours: [
  {
    "name": "Classic",
    "tag": "The original",
    "price": 7.5,
    "color": "#e0a662",
    "ink": "#2b160c",
    "word": "Classic",
    "layers": ["fingers", "cream", "fingers", "cream", "cocoa"],
    "img": "",
    "alt": "Classic tiramisu: soaked sponge, mascarpone cream and a cocoa top",
    "text": "Espresso soaked sponge, vanilla mascarpone, and a proper snowfall of cocoa. The one everything else is measured against.",
    "allergens": "",
    "buyUrl": ""
  },
  {
    "name": "Matcha Blueberry",
    "tag": "The new one",
    "price": 8.0,
    "color": "#b9b2e8",
    "ink": "#2b160c",
    "word": "Matcha",
    "layers": ["fingers", "cream", "blueberry", "fingers", "cream", "matcha"],
    "img": "",
    "alt": "Matcha blueberry tiramisu: blueberry compote through the middle and a matcha top",
    "text": "Ceremonial grade matcha dusted thick over vanilla cream, with a ribbon of blueberry compote through the middle. Earthy, bright, and dangerously easy to finish.",
    "allergens": "",
    "buyUrl": ""
  },
  {
    "name": "Biscoff",
    "tag": "The crowd pleaser",
    "price": 8.5,
    "color": "#b8462a",
    "ink": "#fff3e0",
    "word": "Biscoff",
    "layers": ["biscuits", "cream-biscoff", "biscuits", "cream-biscoff", "crumbs"],
    "img": "",
    "alt": "Biscoff tiramisu: caramel biscuit, Biscoff cream and a crumb top",
    "text": "Caramel biscuit layers, Biscoff cream, and crumbs on top. Tastes like the biscuit tin and a coffee shop had a baby.",
    "allergens": "",
    "buyUrl": ""
  }
],

  /* One size for now. Add more entries here and the page shows a size picker again.
     mult multiplies the flavour's price, e.g. 1.9 for a box of two. */
  sizes: [
  {
    "name": "Individual tub",
    "mult": 1.0,
    "note": "for one"
  }
]
};

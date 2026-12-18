# Get website orders, payments and a dashboard

When this is set up:

- every order placed on the website lands in your own Google Sheet, and you get an email for each one;
- you manage orders from a **dashboard** on your phone, with one-tap buttons;
- when you confirm an order, the customer gets a **Monzo payment link** for the exact amount.

It is free and takes about 15 minutes. You only do it once.

## Before you start

- Orders are taken **Monday to Wednesday** (UK time) for **Saturday**. To change the days, edit `ORDER_DAYS` and `COLLECTION_DAY` in `Code.gs` and `schedule` in the site's `src/js/config.js` (or ask Claude).
- Delivery is free and only within Diss for now (set `radiusMiles` to add the area around it). The area, fees and Saturday time slots are in `src/js/config.js`.

## 1. Make the Sheet

1. Sign in to Google as **tiermisuadmin@gmail.com** (sign out of other accounts first, or use a private window), then go to [sheets.new](https://sheets.new). Making the Sheet and script in that account means payment emails to customers come from it, and the orders stay in that account's Drive.
2. Name it, for example **Tiermisu orders**.

## 2. Add the script

1. In the Sheet, click **Extensions → Apps Script**. A new tab opens with some code in it.
2. Delete everything in that code box. Open [`Code.gs`](Code.gs), copy all of it, and paste it in.
3. Fill in the settings near the top, between the quotes:
   - `MONZO_LINK`: leave it empty. Monzo Business payment links have a fixed amount, so you make a one-off link for each order and paste it in on the dashboard (see "Day to day").
   - `DASHBOARD_PASSWORD`: a password for your dashboard, at least 8 characters. Don't reuse your Google or bank password.
   - `ORDERS_EMAIL` is already `tiermisuadmin@gmail.com`. New-order emails go there, and when customers reply to a payment email, the reply goes there too.
   - Optional: set `EMAIL_ME` to `false` if you don't want an email for every new order.
4. Click the **Save** icon (the floppy disk).
5. Now add the dashboard page: in the left panel, click **+** next to **Files**, choose **HTML**, and name it exactly `Dashboard` (Apps Script adds `.html`). Delete what's in it, paste all of [`Dashboard.html`](Dashboard.html), and save.

## 3. Try it once

1. In the bar above the code (back in `Code.gs`), pick **testOrder** from the function list, then click **Run**.
2. Google asks for permission. Click **Review permissions**, pick your account, then **Advanced → Go to (your project name) (unsafe)** → **Allow**. This is normal for your own scripts: it is your script asking to use your own Sheet and email.
3. Go back to the Sheet. You should see an **Orders** tab with a test row, and a test email in your inbox.
4. Back in Apps Script, pick **setUp** from the function list and click **Run** (allow it again if asked). This lets the script send payment links, and adds a Status dropdown to the Sheet.

## 4. Put it online

1. In Apps Script, click **Deploy → New deployment**.
2. Click the gear next to **Select type** and choose **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**. ("Anyone" lets the website send orders in. The dashboard is still behind your password, and nobody can open your Sheet.)
4. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.

## 5. Open your dashboard

1. Open that URL on your phone and enter your dashboard password. It remembers you on that phone.
2. Add it to your home screen (iPhone: Share → **Add to Home Screen**; Android: menu → **Add to Home screen**) so it opens like an app.
3. You should see the test order. Tap **Cancel** twice to clear it.

## 6. Connect the website

Send the same `/exec` URL to Claude, who will connect the site. (Or do it yourself: paste it between the quotes of `sheetUrl` in `src/js/config.js`, run `node build.mjs` and publish.)

Then place a test order on the live site and check that it shows up on the dashboard.

## Day to day, on the dashboard

Orders are grouped by collection day. Each day starts with **what to make**, for example "Classic: 4 × Solo slice, 1 × Party tray". Tabs at the top filter by stage: **To do**, **New**, **Awaiting payment**, **Paid** and **Done**.

1. **New order:** in the Monzo Business app, make a one-off payment link (or invoice) for the order's total, with the order number as the reference. Copy the link, paste it into the order's **Monzo payment link** box, and tap **Confirm & send**.
   - If the customer gave an **email**, they're emailed the link with their total and order number.
   - If they gave a **phone number**, tap **WhatsApp pay link**. WhatsApp opens with the message and link ready, so you just press send.
   - If you confirm without a link, the customer is told a payment link is coming. Paste it later in the same box and tap **Send pay link**.
2. **Money arrives in Monzo** with that order number: tap **Mark paid**.
3. **Customer collects:** tap **Mark collected**. It moves to **Done**.

**Delivery orders** show the address (tap it for Google Maps), and each day's "what to make" box counts the deliveries.

**Before launch and testing:** under **Weeks**, **Orders open from** is set to Monday 18 Jan 2027. Until then, the website shows a countdown and the newsletter signup instead of the order box. To try the whole flow before then, turn **Test mode** on. The website then takes orders on any day, marked TEST ORDER, and the dashboard shows an orange banner. Turn it off when you're done.

**Taking a week off:** tap **Weeks** at the top and switch that Saturday to **Closed**. The website then stops taking orders for that week and tells customers when orders open again. Switch it back to **Open** any time.

**Cancel** needs two taps so you can't do it by accident. Cancelled orders can be restored from **Done**. The dashboard refreshes itself every minute, or tap ↻.

Everything is still in the Sheet if you ever want it: the dashboard just reads and updates it. You can also change Status in the Sheet; setting it to **Confirmed** there sends the payment link too.

## If you change the script later

Click **Deploy → Manage deployments**, click the pencil on your deployment, set **Version: New version**, and **Deploy**. The URL stays the same. (Choosing "New deployment" instead gives a new URL that you would have to connect again.) Changes to the settings at the top, such as the password, also need this step.

## If something goes wrong

- **Nothing arrives:** check that **Who has access** is **Anyone**, and that the site uses the URL ending in `/exec`, not `/dev`.
- **The dashboard says to set DASHBOARD_PASSWORD:** fill it in (8+ characters), save, and deploy a new version as above.
- **"Too many wrong passwords":** wait an hour, then try again.
- **The customer sees "that did not go through":** their order was copied so they can DM it to you instead. Check the URL and try a test order.
- **Confirming doesn't send a link:** a pay link is only sent once `MONZO_LINK` is filled in (and a new version deployed). Also check you ran **setUp**. The order card shows what happened.
- **No emails:** look in spam. Google allows about 100 script emails a day on a free account. Orders still reach the Sheet either way.

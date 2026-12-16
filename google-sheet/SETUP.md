# Get website orders in a Google Sheet

When this is set up, every order placed on the website appears as a new row in your own Google Sheet, and you get an email for each one. It is free and takes about 10 minutes. You only do it once.

## 1. Make the Sheet

1. Go to [sheets.new](https://sheets.new) (signed in to the Google account you want orders in).
2. Name it, for example **Tiermisu orders**.

## 2. Add the script

1. In the Sheet, click **Extensions → Apps Script**. A new tab opens with some code in it.
2. Delete everything in that code box.
3. Open [`Code.gs`](Code.gs), copy all of it, and paste it into the code box.
4. Click the **Save** icon (the floppy disk).
5. Optional: if you don't want an email for every order, change `var EMAIL_ME = true;` to `var EMAIL_ME = false;` near the top, and save again.

## 3. Try it once

1. In the bar above the code, pick **testOrder** from the function list, then click **Run**.
2. Google asks for permission. Click **Review permissions**, pick your account, then **Advanced → Go to (your project name) (unsafe)** → **Allow**. This is normal for your own scripts: it is your script asking to use your own Sheet and email.
3. Go back to the Sheet. You should see an **Orders** tab with a test row, and a test email in your inbox. Delete the test row whenever you like.

## 4. Put it online

1. In Apps Script, click **Deploy → New deployment**.
2. Click the gear next to **Select type** and choose **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**. ("Anyone" lets the website send orders in. Nobody can see your Sheet.)
4. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.
5. Optional check: paste that URL in a browser tab. It should say "Tiermisu orders are connected".

## 5. Connect the website

1. Open `src/js/config.js` and paste the URL between the quotes of `sheetUrl`:

   ```js
   sheetUrl: "https://script.google.com/macros/s/AKfy.../exec",
   ```

   `mode` should be `"sheet"` (it already is).
2. Run `node build.mjs` and publish as usual. (Or ask Claude to do steps 1 and 2 for you: just send the URL.)

Place a test order on the live site to check it lands in the Sheet.

## Day to day

- Each order has an **Order no.** (like `ST-4K9QZ`) that the customer also sees, so you can match messages to rows.
- The **Status** column starts as **New**. Change it to whatever helps you, such as Confirmed, Paid or Collected.
- The website does not take payment. Message the customer to confirm and arrange payment.

## If you change the script later

Click **Deploy → Manage deployments**, click the pencil on your deployment, set **Version: New version**, and **Deploy**. The URL stays the same, so the website needs no change. (Choosing "New deployment" instead gives a new URL that you would have to paste into `config.js` again.)

## If something goes wrong

- **Nothing arrives in the Sheet:** check that **Who has access** is **Anyone**, and that the URL in `config.js` ends in `/exec`, not `/dev`.
- **The customer sees "that did not go through":** their order was copied so they can DM it to you instead. Check the URL and try a test order.
- **No emails:** check `EMAIL_ME` is `true` and look in spam. Google allows about 100 script emails a day on a free account. Orders still reach the Sheet either way.

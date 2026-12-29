/**
 * Tiermisu orders → Google Sheet
 *
 * Paste this whole file into Extensions → Apps Script of your orders Sheet,
 * then deploy it as a web app (see SETUP.md). Each order placed on the website
 * becomes a new row in the "Orders" tab, and you get an email if EMAIL_ME is true.
 *
 * Payment: when you set an order's Status to "Confirmed", the customer is emailed
 * a Monzo link for the exact total, with the order number as the reference.
 * If they gave a phone number instead of an email, the row gets a WhatsApp link
 * with the message ready to send. Run setUp once to switch this on (see SETUP.md).
 *
 * Dashboard: opening the web app link shows your orders dashboard, where you can
 * confirm, mark paid, mark collected or cancel with one tap. It asks for
 * DASHBOARD_PASSWORD once on each phone or computer. The page itself is in the
 * "Dashboard" HTML file of this project.
 */

// Payment: make a one-off Monzo payment link for each order's total, and paste it
// into the order on your dashboard when you confirm. The customer is emailed it.
var MONZO_LINK = "";          // optional: one link used for every order (a monzo.me link gets the amount filled in)
var PAYMENT_NOTE = "We will send you a payment link shortly.";  // sent when you confirm without a link
var SHOP_NAME = "Tiermisu";   // shown as the sender name and in messages to customers
var DASHBOARD_PASSWORD = "";  // choose one (at least 8 characters) to open your orders dashboard
var DASHBOARD_URL = "https://script.google.com/macros/s/AKfycbzY3bDI390-rY1DOtsJITZt6_qqIjNoNFlNFXTv6sPLxs9E56ywIXV5aInh-MyDkbzw/exec";  // your dashboard link, put in new-order emails
var ORDERS_EMAIL = "tiermisuadmin@gmail.com";  // new orders go here, and customers' replies come here
var EMAIL_ME = true;          // true: email ORDERS_EMAIL every new order. false: Sheet only.
var SHEET_NAME = "Orders";    // the tab the orders go into (it is created if missing)

// When orders are taken, in UK time. Keep these in step with "schedule" in the site's config.js.
// 1 = Monday ... 6 = Saturday, 7 = Sunday. Close a single week from the dashboard instead.
var ORDER_DAYS = [1, 2, 3];   // Monday to Wednesday
var COLLECTION_DAY = 6;       // Saturday
var TIME_ZONE = "Europe/London";
var OPENS_FROM = "2027-01-18"; // no orders before this day (change it from the dashboard's Weeks screen)

var HEADERS = ["Received", "Order no.", "Status", "Flavour", "Size", "Quantity", "Total",
               "Name", "Email or phone", "Collection", "Notes", "Payment link", "Payment request", "Collection date",
               "Delivery address"];
var STATUSES = ["New", "Confirmed", "Paid", "Collected", "Cancelled"];
var COL = { id: 2, status: 3, flavour: 4, size: 5, qty: 6, total: 7, name: 8, contact: 9,
            collection: 10, notes: 11, link: 12, sent: 13, date: 14, address: 15 };

function doPost(e, test) {
  var p = (e && e.parameter) || {};
  if (p.website) return reply_({ ok: true });            // filled in by spam bots only

  var order = {
    id:         clean_(p.id, 20),
    flavour:    clean_(p.flavour, 60),
    size:       clean_(p.size, 60),
    quantity:   Math.max(1, Math.min(99, parseInt(p.quantity, 10) || 1)),
    total:      clean_(p.total, 20),
    name:       clean_(p.name, 80),
    contact:    clean_(p.contact, 120),
    collection: clean_(p.collection, 120),
    address:    p.method === "Delivery" ? clean_(p.address, 200) : "",
    notes:      clean_(p.notes, 300)
  };
  var w = orderWindow_();
  if (!w.open && !test) return reply_(publicSchedule_({ ok: false, error: "closed" }));
  if (w.testing) order.notes = ("TEST ORDER " + order.notes).trim();
  order.date = w.collect;                                 // always this week's collection day
  if (!order.name || !order.contact || !order.flavour) {
    return reply_({ ok: false, error: "missing details" });
  }
  if (!order.id) order.id = "TM-" + Utilities.getUuid().slice(0, 5).toUpperCase();

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = sheet_();
    if (isDuplicate_(sheet, order.id)) return reply_({ ok: true, id: order.id });
    sheet.appendRow([new Date(), text_(order.id), "New", text_(order.flavour), text_(order.size),
                     order.quantity, text_(order.total), text_(order.name), text_(order.contact),
                     text_(order.collection), text_(order.notes), "", "", text_(order.date),
                     text_(order.address)]);
  } finally {
    lock.releaseLock();
  }

  if (EMAIL_ME) {
    try {
      MailApp.sendEmail(ORDERS_EMAIL || Session.getEffectiveUser().getEmail(),
        "New order " + order.id + ": " + order.quantity + " x " + order.flavour,
        "Order " + order.id + "\n\n" +
        order.quantity + " x " + order.flavour + " (" + order.size + ")\n" +
        "Total: " + order.total + "\n\n" +
        "Name: " + order.name + "\n" +
        "Email or phone: " + order.contact + "\n" +
        "When: " + order.collection + "\n" +
        (order.address ? "Deliver to: " + order.address + "\n" : "") +
        (order.notes ? "Notes: " + order.notes + "\n" : "") +
        "\nOpen your dashboard: " + dashboardUrl_() + "\n" +
        "Sheet: " + SpreadsheetApp.getActiveSpreadsheet().getUrl());
    } catch (err) { /* the order is saved even if the email fails */ }
  }
  return reply_({ ok: true, id: order.id });
}

/* Opening the web app link shows the orders dashboard. The website also asks it
   (with ?schedule=1) which weeks are closed, when orders open and if test mode is on. */
function doGet(e) {
  if (e && e.parameter && e.parameter.schedule) return reply_(publicSchedule_({}));
  return HtmlService.createHtmlOutputFromFile("Dashboard")
    .setTitle(SHOP_NAME + " orders")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

function dashboardUrl_() {
  if (DASHBOARD_URL) return DASHBOARD_URL;
  try { return ScriptApp.getService().getUrl() || ""; } catch (err) { return ""; }
}

/* ---------- weekly order window ---------- */

function today_() { return Utilities.formatDate(new Date(), TIME_ZONE, "yyyy-MM-dd"); }
function addDays_(iso, n) {
  var p = iso.split("-"), d = new Date(Date.UTC(+p[0], p[1] - 1, +p[2] + n));
  return d.toISOString().slice(0, 10);
}
function weekday_(iso) {                                  // 1 = Monday ... 7 = Sunday
  var p = iso.split("-"), d = new Date(Date.UTC(+p[0], p[1] - 1, +p[2])).getUTCDay();
  return d === 0 ? 7 : d;
}
function collectFor_(iso) { return addDays_(iso, (COLLECTION_DAY - weekday_(iso) + 7) % 7); }

/* Collection dates (like "2026-12-19") of the weeks you closed, from today on. */
function closedWeeks_() {
  var list = JSON.parse(PropertiesService.getScriptProperties().getProperty("closedWeeks") || "[]");
  var today = today_();
  return list.filter(function (d) { return d >= today; });
}

/* Test mode lets orders in on any day, for trying the whole flow before launch. */
function settings_() {
  var p = PropertiesService.getScriptProperties();
  var from = p.getProperty("opensFrom");
  return { testOpen: p.getProperty("testOpen") === "1", opensFrom: from === null ? OPENS_FROM : from };
}

function publicSchedule_(obj) {
  var st = settings_();
  obj.closed = closedWeeks_(); obj.testOpen = st.testOpen; obj.opensFrom = st.opensFrom;
  return obj;
}

function orderWindow_() {
  var today = today_(), collect = collectFor_(today), st = settings_();
  if (st.testOpen) return { open: true, collect: collect, testing: true };
  return { open: (!st.opensFrom || today >= st.opensFrom) &&
                 ORDER_DAYS.indexOf(weekday_(today)) >= 0 && closedWeeks_().indexOf(collect) < 0,
           collect: collect };
}

/* ---------- dashboard ---------- */

/* The next 8 collection days, whether each is open, and how many orders it has. */
function dashboardWeeks(password) {
  auth_(password);
  var closed = closedWeeks_(), first = collectFor_(today_()), weeks = [], counts = {};
  var sheet = sheet_(), last = sheet.getLastRow();
  if (last >= 2) sheet.getRange(2, 1, last - 1, HEADERS.length).getValues().forEach(function (v) {
    var o = order_(v, 0);
    if (o.status !== "Cancelled") counts[o.date] = (counts[o.date] || 0) + 1;
  });
  for (var i = 0; i < 8; i++) {
    var d = addDays_(first, 7 * i);
    weeks.push({ date: d, closed: closed.indexOf(d) >= 0, orders: counts[d] || 0,
                 from: addDays_(d, Math.min.apply(null, ORDER_DAYS) - COLLECTION_DAY),
                 to: addDays_(d, Math.max.apply(null, ORDER_DAYS) - COLLECTION_DAY) });
  }
  var st = settings_();
  return { weeks: weeks, testOpen: st.testOpen, opensFrom: st.opensFrom };
}

function dashboardSetSettings(password, testOpen, opensFrom) {
  auth_(password);
  if (opensFrom && !/^\d{4}-\d{2}-\d{2}$/.test(opensFrom)) throw new Error("Bad date");
  var p = PropertiesService.getScriptProperties();
  p.setProperty("testOpen", testOpen ? "1" : "0");
  p.setProperty("opensFrom", opensFrom || "");
  return dashboardWeeks(password);
}

function dashboardSetWeek(password, date, closed) {
  auth_(password);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Bad date");
  var list = closedWeeks_().filter(function (d) { return d !== date; });
  if (closed) list.push(date);
  PropertiesService.getScriptProperties().setProperty("closedWeeks", JSON.stringify(list.sort()));
  return dashboardWeeks(password);
}

function dashboardOrders(password) {
  auth_(password);
  var sheet = sheet_(), last = sheet.getLastRow(), orders = [];
  if (last >= 2) {
    var rows = sheet.getRange(2, 1, last - 1, HEADERS.length).getValues();
    for (var i = 0; i < rows.length; i++) if (rows[i][COL.id - 1]) orders.push(order_(rows[i], i + 2));
  }
  return { shop: SHOP_NAME, monzo: !!MONZO_LINK, pasteLinks: true, statuses: STATUSES, orders: orders };
}

function dashboardSetStatus(password, row, id, status, payLink) {
  auth_(password);
  if (STATUSES.indexOf(status) < 0) throw new Error("Unknown status");
  payLink = checkLink_(payLink);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = sheet_();
    if (String(sheet.getRange(row, COL.id).getValue()) !== id) {
      throw new Error("The Sheet changed. Refresh and try again.");
    }
    sheet.getRange(row, COL.status).setValue(status);
    if (status === "Confirmed") requestPayment_(sheet, row, payLink);
    return order_(sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0], row);
  } finally {
    lock.releaseLock();
  }
}

/* Sends (or re-sends) a payment link for an order that is already confirmed. */
function dashboardSendLink(password, row, id, payLink) {
  auth_(password);
  payLink = checkLink_(payLink);
  if (!payLink) throw new Error("Paste the payment link first");
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = sheet_();
    if (String(sheet.getRange(row, COL.id).getValue()) !== id) {
      throw new Error("The Sheet changed. Refresh and try again.");
    }
    sheet.getRange(row, COL.sent).setValue("");
    requestPayment_(sheet, row, payLink);
    return order_(sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0], row);
  } finally {
    lock.releaseLock();
  }
}

function checkLink_(link) {
  link = String(link || "").trim();
  if (link && !/^https:\/\/[^\s"<>]{4,490}$/.test(link)) throw new Error("That doesn't look like a payment link. It should start with https://");
  return link;
}

function order_(v, row) {
  var tz = Session.getScriptTimeZone(), date = v[COL.date - 1];
  if (date instanceof Date) date = Utilities.formatDate(date, tz, "yyyy-MM-dd");
  var got = v[0] instanceof Date ? v[0] : null;
  return {
    row: row, id: String(v[COL.id - 1]), status: String(v[COL.status - 1] || "New"),
    received: got ? Utilities.formatDate(got, tz, "yyyy-MM-dd'T'HH:mm") : "",
    flavour: String(v[COL.flavour - 1]), size: String(v[COL.size - 1]), qty: Number(v[COL.qty - 1]) || 1,
    total: String(v[COL.total - 1]), name: String(v[COL.name - 1]), contact: String(v[COL.contact - 1]),
    collection: String(v[COL.collection - 1]), notes: String(v[COL.notes - 1]),
    link: String(v[COL.link - 1]), sent: String(v[COL.sent - 1]), date: String(date || ""),
    address: String(v[COL.address - 1] || "")
  };
}

/* Checks the dashboard password, and locks the dashboard for an hour after 10 wrong tries. */
function auth_(password) {
  if (String(DASHBOARD_PASSWORD).length < 8) {
    throw new Error("Set DASHBOARD_PASSWORD (8 or more characters) at the top of the script, then save and deploy a new version.");
  }
  var cache = CacheService.getScriptCache(), fails = Number(cache.get("fails") || 0);
  if (fails >= 10) throw new Error("Too many wrong passwords. Try again in an hour.");
  if (password !== DASHBOARD_PASSWORD) {
    cache.put("fails", String(fails + 1), 3600);
    throw new Error("Wrong password");
  }
}

/* ---------- payment links ---------- */

/* Run this once from the editor. It lets the script email customers when you
   confirm an order, and adds the Status dropdown. Running it again is harmless. */
function setUp() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "onStatusChange") ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger("onStatusChange").forSpreadsheet(ss).onEdit().create();
  sheet_();
}

/* Runs on every edit of the Sheet (once setUp has been run). */
function onStatusChange(e) {
  var range = e && e.range;
  if (!range || range.getSheet().getName() !== SHEET_NAME) return;
  if (range.getColumn() > COL.status || range.getLastColumn() < COL.status) return;
  for (var r = Math.max(2, range.getRow()); r <= range.getLastRow(); r++) {
    requestPayment_(range.getSheet(), r);
  }
}

/* Sends the payment link for one row if it is Confirmed and has not been sent yet. */
function requestPayment_(sheet, row, payLink) {
  var v = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
  if (String(v[COL.status - 1]).trim().toLowerCase() !== "confirmed") return;
  if (v[COL.sent - 1]) return;                                  // already done
  var id = String(v[COL.id - 1]), name = String(v[COL.name - 1]).split(" ")[0];
  var amount = amount_(v[COL.total - 1]);
  var link = payLink || String(MONZO_LINK || "").trim(), prefilled = !!payLink;
  var me = payLink ? null : /^(?:https?:\/\/)?monzo\.me\/([^\/?#]+)/.exec(link);
  if (me && amount) {                       // a monzo.me link can carry the amount and reference
    link = "https://monzo.me/" + me[1] + "/" + amount + "?d=" + encodeURIComponent(id);
    prefilled = true;
  }
  if (link) sheet.getRange(row, COL.link).setValue(link);
  var what = v[COL.qty - 1] + " x " + v[COL.flavour - 1] + " (" + v[COL.size - 1] + ")";
  var message = "Hi " + name + ", your " + SHOP_NAME + " order " + id + " is confirmed: " + what +
                ", " + v[COL.collection - 1] + ". Total " + v[COL.total - 1] + ".\n\n" +
                (!link ? PAYMENT_NOTE : prefilled
                  ? "Please pay " + v[COL.total - 1] + " here: " + link + "\nIf it asks for a reference, please use " + id + "."
                  : "Please pay " + v[COL.total - 1] + " here: " + link + "\n" +
                    "Enter the amount " + v[COL.total - 1] + " and put " + id + " as the reference, so we can match it to your order.") +
                "\n\nThank you!";

  var contact = String(v[COL.contact - 1]).trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
    MailApp.sendEmail({ to: contact, name: SHOP_NAME, replyTo: ORDERS_EMAIL || undefined,
      subject: "Your " + SHOP_NAME + " order " + id + " is confirmed", body: message });
    sheet.getRange(row, COL.sent).setValue("Emailed " + Utilities.formatDate(new Date(),
      Session.getScriptTimeZone(), "d MMM, HH:mm"));
  } else {
    var phone = phone_(contact);
    sheet.getRange(row, COL.sent).setValue(phone
      ? "https://wa.me/" + phone + "?text=" + encodeURIComponent(message)
      : "No email or UK mobile: message the customer yourself");
  }
}

/* "£15.00" → "15.00" */
function amount_(total) {
  var n = parseFloat(String(total).replace(/[^0-9.]/g, ""));
  return n > 0 ? n.toFixed(2) : "";
}

/* "07700 900123" → "447700900123" (UK numbers), "+44 7700..." → "447700..." */
function phone_(s) {
  var d = String(s).replace(/[^0-9+]/g, "");
  if (/^\+\d{8,15}$/.test(d)) return d.slice(1);
  if (/^00\d{8,15}$/.test(d)) return d.slice(2);
  if (/^0\d{9,10}$/.test(d)) return "44" + d.slice(1);
  return "";
}

/* Run this once from the editor to try it: it adds a test order row and sends the email. */
function testOrder() {
  doPost({ parameter: { id: "TEST-" + Date.now() % 100000, flavour: "Classic", size: "Individual tub (for one)",
    quantity: "1", total: "£7.50", name: "Test customer", contact: "07700 900000",
    collection: "Test order", notes: "This is a test, cancel me" } }, true);
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  var head = sheet.getRange(1, 1, 1, HEADERS.length);
  if (head.getValues()[0].join("") !== HEADERS.join("")) {      // new Sheet, or new columns added
    head.setValues([HEADERS]).setFontWeight("bold");
    sheet.setFrozenRows(1);
    sheet.getRange(2, COL.status, sheet.getMaxRows() - 1, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(true).build());
  }
  return sheet;
}

function isDuplicate_(sheet, id) {
  var last = sheet.getLastRow();
  if (last < 2) return false;
  var from = Math.max(2, last - 199);                       // the last 200 orders is plenty
  var ids = sheet.getRange(from, 2, last - from + 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (ids[i][0] === id) return true;
  return false;
}

/* Trims and shortens what the customer typed. */
function clean_(v, max) {
  return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max);
}

/* Keeps a cell as plain text: phone numbers keep their leading 0, "20/12" stays
   as typed rather than becoming a date, and nothing runs as a formula. */
function text_(v) {
  return v ? "'" + v : "";
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

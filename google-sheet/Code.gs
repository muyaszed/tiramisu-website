/**
 * Tiermisu orders → Google Sheet
 *
 * Paste this whole file into Extensions → Apps Script of your orders Sheet,
 * then deploy it as a web app (see SETUP.md). Each order placed on the website
 * becomes a new row in the "Orders" tab, and you get an email if EMAIL_ME is true.
 */

var EMAIL_ME = true;          // true: email me every new order. false: Sheet only.
var SHEET_NAME = "Orders";    // the tab the orders go into (it is created if missing)

var HEADERS = ["Received", "Order no.", "Status", "Flavour", "Size", "Quantity", "Total",
               "Name", "Phone or email", "Collection", "Notes"];

function doPost(e) {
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
    notes:      clean_(p.notes, 300)
  };
  if (!order.name || !order.contact || !order.flavour) {
    return reply_({ ok: false, error: "missing details" });
  }
  if (!order.id) order.id = "ST-" + Utilities.getUuid().slice(0, 5).toUpperCase();

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = sheet_();
    if (isDuplicate_(sheet, order.id)) return reply_({ ok: true, id: order.id });
    sheet.appendRow([new Date(), text_(order.id), "New", text_(order.flavour), text_(order.size),
                     order.quantity, text_(order.total), text_(order.name), text_(order.contact),
                     text_(order.collection), text_(order.notes)]);
  } finally {
    lock.releaseLock();
  }

  if (EMAIL_ME) {
    try {
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
        "New order " + order.id + ": " + order.quantity + " x " + order.flavour,
        "Order " + order.id + "\n\n" +
        order.quantity + " x " + order.flavour + " (" + order.size + ")\n" +
        "Total: " + order.total + "\n\n" +
        "Name: " + order.name + "\n" +
        "Phone or email: " + order.contact + "\n" +
        "Collection: " + order.collection + "\n" +
        (order.notes ? "Notes: " + order.notes + "\n" : "") +
        "\nAll orders: " + SpreadsheetApp.getActiveSpreadsheet().getUrl());
    } catch (err) { /* the order is saved even if the email fails */ }
  }
  return reply_({ ok: true, id: order.id });
}

/* Opening the web app URL in a browser shows this, so you can check it is live. */
function doGet() {
  return ContentService.createTextOutput("Tiermisu orders are connected. Orders from the website will appear in your Sheet.");
}

/* Run this once from the editor to try it: it adds a test order row and sends the email. */
function testOrder() {
  doPost({ parameter: { id: "TEST-" + Date.now() % 100000, flavour: "Classic", size: "Solo slice (for one)",
    quantity: "1", total: "£7.50", name: "Test customer", contact: "07700 900000",
    collection: "Saturday 2pm", notes: "This is a test, delete me" } });
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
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

/**
 * TÍNH TIỀN XE — API kết nối Google Sheet
 * Cách dùng: dán toàn bộ file này vào Extensions > Apps Script của Google Sheet,
 * sau đó Deploy > New deployment > Web app.
 */

function doPost(e) {
  var result;
  try {
    var body = JSON.parse(e.postData.contents);
    var action = body.action;
    switch (action) {
      case "login": result = login(body.username, body.password); break;
      case "register": result = register(body.username, body.password, body.displayName); break;
      case "getTiers": result = getTiers(body.username); break;
      case "saveTiers": result = saveTiers(body.username, body.tiers); break;
      case "getRides": result = getRides(body.username); break;
      case "addRide": result = addRide(body.username, body.ride); break;
      case "deleteRide": result = deleteRide(body.username, body.rideId); break;
      case "listDrivers": result = listDrivers(); break;
      default: result = { ok: false, error: "Không rõ hành động: " + action };
    }
  } catch (err) {
    result = { ok: false, error: String(err) };
  }
  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

// Cho phép kiểm tra nhanh bằng cách mở URL trên trình duyệt
function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, message: "API tính tiền xe đang chạy." }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ---------- Sheet helpers ----------
function getSheet(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  return sheet;
}

function ensureHeaders(sheet, headers) {
  var first = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  var isEmpty = first.every(function (c) { return c === ""; });
  if (isEmpty) sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
}

function usersSheet() {
  var s = getSheet("DANG_NHAP");
  ensureHeaders(s, ["username", "password", "role", "displayName"]);
  return s;
}
function tiersSheet() {
  var s = getSheet("BAC_GIA");
  ensureHeaders(s, ["username", "from", "to", "price"]);
  return s;
}
function ridesSheet() {
  var s = getSheet("Lich su cuoc");
  ensureHeaders(s, ["id", "username", "timestamp", "mode", "km", "fee", "surcharge", "total", "note"]);
  return s;
}

function getAllRows(sheet) {
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var rows = [];
  for (var i = 1; i < data.length; i++) {
    var row = {};
    for (var j = 0; j < headers.length; j++) row[headers[j]] = data[i][j];
    row.__row = i + 1;
    rows.push(row);
  }
  return rows;
}

// ---------- Actions ----------
function login(username, password) {
  var rows = getAllRows(usersSheet());
  var found = rows.find(function (r) {
    return String(r.username).toLowerCase() === String(username).toLowerCase() && String(r.password) === String(password);
  });
  if (!found) return { ok: false, error: "Sai tên đăng nhập hoặc mật khẩu." };
  return { ok: true, user: { username: found.username, role: found.role, displayName: found.displayName } };
}

function register(username, password, displayName) {
  var sheet = usersSheet();
  var rows = getAllRows(sheet);
  if (rows.some(function (r) { return String(r.username).toLowerCase() === String(username).toLowerCase(); })) {
    return { ok: false, error: "Tên đăng nhập đã tồn tại." };
  }
  sheet.appendRow([username, password, "driver", displayName || username]);
  return { ok: true, user: { username: username, role: "driver", displayName: displayName || username } };
}

function getTiers(username) {
  var rows = getAllRows(tiersSheet()).filter(function (r) { return r.username === username; });
  return {
    ok: true,
    tiers: rows.map(function (r) { return { from: r.from, to: r.to === "" ? null : r.to, price: r.price }; }),
  };
}

function saveTiers(username, tiers) {
  var sheet = tiersSheet();
  var data = sheet.getDataRange().getValues();
  for (var i = data.length - 1; i >= 1; i--) {
    if (data[i][0] === username) sheet.deleteRow(i + 1);
  }
  (tiers || []).forEach(function (t) {
    sheet.appendRow([username, t.from, t.to === null || t.to === undefined ? "" : t.to, t.price]);
  });
  return { ok: true };
}

function getRides(username) {
  var rows = getAllRows(ridesSheet()).filter(function (r) { return r.username === username; });
  return {
    ok: true,
    rides: rows.map(function (r) {
      return { id: r.id, timestamp: r.timestamp, mode: r.mode, km: r.km === "" ? null : r.km, fee: r.fee, surcharge: r.surcharge, total: r.total, note: r.note };
    }),
  };
}

function addRide(username, ride) {
  var sheet = ridesSheet();
  sheet.appendRow([ride.id, username, ride.timestamp, ride.mode, ride.km === null ? "" : ride.km, ride.fee, ride.surcharge, ride.total, ride.note || ""]);
  return { ok: true };
}

function deleteRide(username, rideId) {
  var sheet = ridesSheet();
  var data = sheet.getDataRange().getValues();
  for (var i = data.length - 1; i >= 1; i--) {
    if (data[i][1] === username && String(data[i][0]) === String(rideId)) {
      sheet.deleteRow(i + 1);
      break;
    }
  }
  return { ok: true };
}

function listDrivers() {
  var users = getAllRows(usersSheet()).filter(function (r) { return r.role === "driver"; });
  var rides = getAllRows(ridesSheet());
  var drivers = users.map(function (u) {
    var mine = rides.filter(function (r) { return r.username === u.username; });
    var revenue = mine.reduce(function (s, r) { return s + (Number(r.total) || 0); }, 0);
    return { username: u.username, displayName: u.displayName, count: mine.length, revenue: revenue };
  });
  return { ok: true, drivers: drivers };
}

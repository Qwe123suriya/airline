/**
 * รายชื่อแอดมิน Sky & Sea Tycoon: pulls the admin list from the website into the "แอดมิน" tab.
 * วางโค้ดนี้ใน Google Sheet "รายชื่อแอดมิน Sky & Sea Tycoon" → ส่วนขยาย → Apps Script
 *
 * ตั้งค่าครั้งเดียว:
 *   1) Apps Script → ⚙️ การตั้งค่าโปรเจ็กต์ → พร็อพเพอร์ตีของสคริปต์ → เพิ่ม ROSTER_KEY = ค่าเดียวกับ ROSTER_KEY ใน Cloudflare
 *   2) เลือกฟังก์ชัน setup แล้วกด ▶ เรียกใช้ (อนุญาตสิทธิ์ครั้งแรก) → ดึงรายชื่อทันที และตั้งให้ดึงเองทุก 1 ชั่วโมง
 * หลังจากนั้นใน Sheet จะมีเมนู "🛠️ แอดมิน → 🔄 ดึงรายชื่อตอนนี้"
 *
 * ไม่มีรหัสหรือรหัสคอมพิวเตอร์ในรายชื่อนี้ · คอลัมน์ "หมายเหตุ" ที่พิมพ์เองจะถูกเก็บไว้ (จับคู่ตามเลขแอดมิน)
 */
const ROSTER_URL = 'https://test.skyseatycoon.com/admin/roster.json';   // เปลี่ยนเป็น https://skyseatycoon.com/admin/roster.json หลังลงเว็บจริง
const TAB = 'แอดมิน';
const STATUS = {pending: 'รออนุมัติ', active: 'ใช้งาน', revoked: 'ยกเลิกแล้ว'};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('🛠️ แอดมิน').addItem('🔄 ดึงรายชื่อตอนนี้', 'syncAdmins').addToUi();
}

function setup() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'syncAdmins').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncAdmins').timeBased().everyHours(1).create();
  syncAdmins();
}

function syncAdmins() {
  const key = PropertiesService.getScriptProperties().getProperty('ROSTER_KEY');
  if (!key) throw new Error('ยังไม่ได้ตั้ง ROSTER_KEY ในพร็อพเพอร์ตีของสคริปต์');
  const res = UrlFetchApp.fetch(ROSTER_URL, {headers: {Authorization: 'Bearer ' + key}, muteHttpExceptions: true});
  if (res.getResponseCode() !== 200) throw new Error('ดึงรายชื่อไม่ได้: ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 200));
  const data = JSON.parse(res.getContentText());
  const sh = SpreadsheetApp.getActive().getSheetByName(TAB);
  // keep the notes typed by hand, matched by admin number
  const old = sh.getDataRange().getValues(), notes = {};
  for (let i = 1; i < old.length; i++) if (old[i][0] && old[i][6]) notes[String(old[i][0])] = old[i][6];
  const rows = [['–', 'ผู้พัฒนา', 'ผู้พัฒนา (เข้าด้วย ADMIN_KEY)', 'ใช้งาน', '–', '–', notes['–'] || 'จัดการแอดมินได้คนเดียว']];
  for (const a of data.admins) rows.push(["'" + a.no, a.name, 'แอดมิน', STATUS[a.status] || a.status, a.requested, a.approved || '–', notes[a.no] || '']);
  sh.getRange(2, 1, Math.max(sh.getLastRow(), 2), 7).clearContent();
  sh.getRange(2, 1, rows.length, 7).setValues(rows);
  sh.getRange('I1').setValue('ดึงล่าสุด ' + data.at + ' (เวลาไทย)');
}

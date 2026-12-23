#!/usr/bin/env node
// Status Claude Code di profil Discord (Rich Presence).
//
// Pasang:   node discord-status-claude.js install <APPLICATION_ID>
// Lepas:    node discord-status-claude.js uninstall
//
// Setelah dipasang, Claude Code memanggil file ini lewat hooks setiap kali
// sesi dimulai, kamu mengirim pesan, Claude selesai menjawab, atau sesi ditutup.
// Sebuah proses kecil di latar belakang menyambung ke aplikasi Discord di
// laptop yang sama dan mengatur status "Playing". Proses itu berhenti sendiri
// saat tidak ada sesi Claude Code yang terbuka.
// Tidak butuh paket tambahan: cukup Node.js.

const fs = require("fs");
const os = require("os");
const path = require("path");
const net = require("net");
const { spawn } = require("child_process");

const FOLDER = path.join(os.homedir(), ".claude", "discord-status");
const SKRIP = path.join(FOLDER, "presence.js");
const CONFIG = path.join(FOLDER, "config.json");
const STATE = path.join(FOLDER, "state.json");
const LOCK = path.join(FOLDER, "daemon.pid");
const SETTINGS = path.join(os.homedir(), ".claude", "settings.json");
const PENANDA = "discord-status";

const EVENTS = ["SessionStart", "UserPromptSubmit", "Stop", "SessionEnd"];

function bacaJson(file, cadangan) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return cadangan;
  }
}

function tulisJson(file, isi) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(isi, null, 2));
  fs.renameSync(tmp, file);
}

// ---------- pasang / lepas ----------

function perintahHook() {
  const node = process.execPath.replace(/\\/g, "/");
  const skrip = SKRIP.replace(/\\/g, "/");
  return `"${node}" "${skrip}" hook`;
}

function install(appId) {
  if (!/^\d{15,22}$/.test(appId || "")) {
    console.error("Application ID harus berupa angka panjang dari Discord Developer Portal.");
    console.error("Contoh: node discord-status-claude.js install 123456789012345678");
    process.exit(1);
  }
  fs.mkdirSync(FOLDER, { recursive: true });
  if (path.resolve(__filename) !== path.resolve(SKRIP)) fs.copyFileSync(__filename, SKRIP);
  const lama = bacaJson(CONFIG, {});
  tulisJson(CONFIG, { tampilkanProyek: true, ...lama, appId });

  if (fs.existsSync(SETTINGS)) fs.copyFileSync(SETTINGS, SETTINGS + ".sebelum-discord");
  const s = bacaJson(SETTINGS, {});
  s.hooks = s.hooks || {};
  for (const ev of EVENTS) {
    const daftar = (s.hooks[ev] || []).filter((g) => !JSON.stringify(g).includes(PENANDA));
    daftar.push({ hooks: [{ type: "command", command: perintahHook(), timeout: 10 }] });
    s.hooks[ev] = daftar;
  }
  tulisJson(SETTINGS, s);

  console.log("Terpasang.");
  console.log("  Skrip   :", SKRIP);
  console.log("  Setelan :", SETTINGS, "(cadangan: settings.json.sebelum-discord)");
  console.log("Tutup Claude Code lalu buka lagi. Pastikan aplikasi Discord desktop sedang terbuka.");
}

function uninstall() {
  const s = bacaJson(SETTINGS, null);
  if (s && s.hooks) {
    for (const ev of Object.keys(s.hooks)) {
      s.hooks[ev] = s.hooks[ev].filter((g) => !JSON.stringify(g).includes(PENANDA));
      if (!s.hooks[ev].length) delete s.hooks[ev];
    }
    if (!Object.keys(s.hooks).length) delete s.hooks;
    tulisJson(SETTINGS, s);
  }
  tulisJson(STATE, { sesi: {} });
  console.log("Hooks dilepas. Status Discord hilang dalam beberapa detik.");
  console.log("Folder", FOLDER, "boleh dihapus.");
}

// ---------- dipanggil oleh hooks Claude Code ----------

function bacaStdin() {
  try {
    return JSON.parse(fs.readFileSync(0, "utf8") || "{}");
  } catch {
    return {};
  }
}

function hook() {
  const masuk = bacaStdin();
  const ev = masuk.hook_event_name;
  const id = masuk.session_id || "tanpa-id";
  const st = bacaJson(STATE, { sesi: {} });
  st.sesi = st.sesi || {};
  const kini = Date.now();
  const lama = st.sesi[id];

  if (ev === "SessionEnd") {
    delete st.sesi[id];
  } else {
    const status = ev === "UserPromptSubmit" ? "kerja" : ev === "Stop" ? "tunggu" : "mulai";
    st.sesi[id] = {
      proyek: path.basename(masuk.cwd || process.cwd()),
      status,
      mulai: lama ? lama.mulai : kini,
      diubah: kini,
    };
  }
  tulisJson(STATE, st);
  if (Object.keys(st.sesi).length && !daemonHidup()) jalankanDaemon();
}

function daemonHidup() {
  const pid = Number(fs.existsSync(LOCK) && fs.readFileSync(LOCK, "utf8"));
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function jalankanDaemon() {
  const anak = spawn(process.execPath, [SKRIP, "daemon"], {
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  });
  anak.unref();
}

// ---------- proses latar: bicara dengan Discord ----------

function jalurPipa(i) {
  if (process.platform === "win32") return `\\\\?\\pipe\\discord-ipc-${i}`;
  const dasar = process.env.XDG_RUNTIME_DIR || process.env.TMPDIR || process.env.TMP || "/tmp";
  return path.join(dasar, `discord-ipc-${i}`);
}

function bingkai(op, data) {
  const isi = Buffer.from(JSON.stringify(data));
  const kepala = Buffer.alloc(8);
  kepala.writeInt32LE(op, 0);
  kepala.writeInt32LE(isi.length, 4);
  return Buffer.concat([kepala, isi]);
}

function sambung(appId) {
  return new Promise((selesai, gagal) => {
    let i = 0;
    const coba = () => {
      if (i > 9) return gagal(new Error("Discord tidak ditemukan"));
      const sok = net.connect(jalurPipa(i++));
      sok.once("connect", () => {
        sok.removeAllListeners("error");
        sok.write(bingkai(0, { v: 1, client_id: appId }));
        sok.once("data", () => selesai(sok));
        sok.on("error", () => {});
      });
      sok.once("error", coba);
    };
    coba();
  });
}

const TEKS = {
  mulai: "Baru membuka sesi",
  kerja: "Claude sedang bekerja",
  tunggu: "Menunggu perintah",
};

function aktivitas(st, config) {
  const daftar = Object.values(st.sesi || {});
  if (!daftar.length) return null;
  daftar.sort((a, b) => b.diubah - a.diubah);
  const atas = daftar[0];
  const mulai = Math.min(...daftar.map((d) => d.mulai));
  const lain = daftar.length > 1 ? ` (+${daftar.length - 1} sesi)` : "";
  return {
    details: config.tampilkanProyek === false ? "Ngoding" : `Proyek ${atas.proyek}`.slice(0, 120),
    state: (TEKS[atas.status] || TEKS.mulai) + lain,
    timestamps: { start: mulai },
  };
}

async function daemon() {
  fs.writeFileSync(LOCK, String(process.pid));
  const config = bacaJson(CONFIG, {});
  if (!config.appId) process.exit(1);

  let sok = null;
  let terakhir = "";
  let nonce = 0;
  const kirim = (act) => {
    sok.write(
      bingkai(1, {
        cmd: "SET_ACTIVITY",
        args: { pid: process.pid, activity: act || undefined },
        nonce: String(++nonce),
      }),
    );
  };

  const putaran = async () => {
    const st = bacaJson(STATE, { sesi: {} });
    // Sesi yang lama tidak memberi kabar (misalnya jendela cmd ditutup paksa) dianggap selesai.
    const batas = Date.now() - 6 * 60 * 60 * 1000;
    for (const [k, v] of Object.entries(st.sesi || {})) if (v.diubah < batas) delete st.sesi[k];
    const act = aktivitas(st, config);

    if (!act) {
      if (sok) {
        kirim(null);
        await new Promise((r) => setTimeout(r, 300));
        sok.end();
      }
      try {
        fs.unlinkSync(LOCK);
      } catch {}
      process.exit(0);
    }

    if (!sok) {
      try {
        sok = await sambung(config.appId);
        sok.on("close", () => {
          sok = null;
          terakhir = "";
        });
        sok.on("error", () => {});
      } catch {
        return; // Discord belum dibuka: coba lagi di putaran berikutnya.
      }
    }
    const kunci = JSON.stringify(act);
    if (kunci !== terakhir) {
      kirim(act);
      terakhir = kunci;
    }
  };

  await putaran();
  setInterval(putaran, 3000);
}

// ---------- masuk ----------

const [perintah, arg] = process.argv.slice(2);
if (perintah === "install") install(arg);
else if (perintah === "uninstall") uninstall();
else if (perintah === "hook") hook();
else if (perintah === "daemon") daemon();
else {
  console.log("Pemakaian:");
  console.log("  node discord-status-claude.js install <APPLICATION_ID>");
  console.log("  node discord-status-claude.js uninstall");
}

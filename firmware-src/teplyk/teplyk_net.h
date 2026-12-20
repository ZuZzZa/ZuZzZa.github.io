// teplyk_net.h — частина прошивки «Теплик» (покласти поруч з teplyk.yaml).
// 1) Коротка адреса teplyk.local (mdns_hostname_set у wifi.on_connect).
// 2) Власна сторінка налаштування Wi-Fi замість стандартної сторінки ESPHome.
//    Поки працює точка доступу Teplyk-XXXX, на всі сторінки віддаємо свою;
//    /config.json і /wifisave лишаються штатними (список мереж і збереження),
//    стандартна сторінка ESPHome доступна на /setup як запасна.
// 3) Режим налаштування за кнопкою BOOT (утримати 3 с): перезапуск і одразу
//    точка доступу Teplyk-XXXX, збережений Wi-Fi не стирається. Якщо за 10 хв
//    нічого не вибрали — перезапуск і повернення у свою мережу.
#pragma once
#include "mdns.h"
#include "esp_attr.h"
#include "driver/gpio.h"
#include "esp_wifi.h"
#include "esphome/core/application.h"
#include "esphome/core/hal.h"
#include "esphome/core/log.h"
#include "esphome/components/wifi/wifi_component.h"
#include "esphome/components/web_server_base/web_server_base.h"
#include "esphome/components/captive_portal/captive_portal.h"

namespace esphome {
namespace teplyk {

#ifdef USE_ESP32
using namespace web_server_idf;  // AsyncWebHandler, AsyncWebServerRequest
#endif

static const char SETUP_HTML[] = R"HTML(<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Teplyk</title><style>
:root{--bg:#f4f4f1;--card:#fff;--fg:#1d1d1b;--mute:#76766f;--line:#e6e6e0;--heat:#e4572e;--ok:#2e9e6b;--btn:#efefea}
@media(prefers-color-scheme:dark){:root{--bg:#141413;--card:#1f1f1d;--fg:#f2f2ee;--mute:#9a9a92;--line:#2e2e2b;--btn:#2a2a27}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
main{max-width:440px;margin:0 auto;padding:20px 16px 40px}h1{font-size:22px;margin:4px 4px 2px;display:flex;justify-content:space-between;align-items:center}
.sub{color:var(--mute);font-size:14px;margin:0 4px 16px}.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 18px;margin-bottom:14px}
.t{font-weight:600;margin-bottom:8px}.net{display:flex;align-items:center;gap:10px;width:100%;padding:12px 10px;border:0;border-radius:12px;background:transparent;color:var(--fg);font:inherit;text-align:left;cursor:pointer}
.net:hover,.net.sel{background:var(--btn)}.net .n{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.net .l{color:var(--mute);font-size:13px}
.bars{display:inline-flex;gap:2px;align-items:flex-end;height:14px}.bars i{width:3px;background:var(--line);border-radius:1px}.bars i.f{background:var(--ok)}
input{width:100%;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--btn);color:var(--fg);font:inherit;margin-top:8px}
button.go{width:100%;padding:13px;border:0;border-radius:12px;background:var(--heat);color:#fff;font:inherit;font-weight:600;margin-top:12px;cursor:pointer}
button.go:disabled{opacity:.5}.lang{border:0;border-radius:12px;background:var(--btn);color:var(--fg);font:inherit;font-size:13px;font-weight:600;padding:8px 12px;cursor:pointer}
.hint{color:var(--mute);font-size:13px;margin-top:10px}.link{background:none;border:0;color:var(--mute);font:inherit;font-size:13px;text-decoration:underline;padding:8px 0;cursor:pointer}
.row{display:flex;justify-content:space-between;align-items:center}
.scan{display:flex;gap:12px;align-items:center;padding:10px 4px}
.spin{flex:none;width:22px;height:22px;border-radius:50%;border:3px solid var(--line);border-top-color:var(--heat);animation:sp 0.9s linear infinite}
@keyframes sp{to{transform:rotate(360deg)}}
.again{width:100%;padding:12px;border:0;border-radius:12px;background:var(--btn);color:var(--fg);font:inherit;font-weight:600;cursor:pointer}
.done{text-align:center;padding:26px 18px}.done .big{font-size:40px;min-height:48px;display:flex;justify-content:center;align-items:center}.hide{display:none}
</style></head><body><main>
<h1><span>Teplyk</span><button class="lang" id="lg"></button></h1>
<div class="sub" id="sub"></div>
<div id="form">
<div class="card"><div class="t row"><span id="tNets"></span><button class="lang" id="rf">↻</button></div><div id="nets"></div>
<button class="link" id="other"></button><input id="ssid" class="hide" autocomplete="off" autocapitalize="none"></div>
<div class="card"><div class="t" id="tPass"></div><input id="psk" type="password" autocomplete="off">
<button class="go" id="save"></button><div class="hint" id="hint"></div></div>
<div class="hint" style="text-align:center"><a href="/setup" style="color:var(--mute)" id="std"></a></div>
</div>
<div id="ok" class="card done hide"><div class="big" id="okI"></div><div class="t" id="okT"></div><div class="hint" id="okH"></div>
<button class="again hide" id="retry" style="margin-top:14px"></button></div>
</main><script>
var L=(navigator.language||"").toLowerCase().indexOf("uk")==0?"uk":"en";try{L=localStorage.getItem("lang")||L}catch(e){}
var T={uk:{sub:"Підключіть Теплик до домашнього Wi-Fi",nets:"Мережі поруч",rf:"Оновити список",scan:"Шукаю мережі поруч…",scanH:"Це займає до 30 секунд, зачекайте.",again:"Шукати ще раз",none:"Мереж не знайдено. Перевірте, що роутер увімкнений і поруч, і шукайте ще раз.",other:"Інша мережа (ввести назву)",ssid:"Назва мережі",pass:"Пароль Wi-Fi",save:"Підключити",pick:"Виберіть мережу",open:"відкрита",tryT:"Підключаюсь до «%s»…",tryH:"Зачекайте до 20 секунд. Якщо це вікно саме закриється — Теплик підключився: поверніть телефон у домашній Wi-Fi і відкрийте http://teplyk.local",okT:"Підключено до «%s»",okH:"Мережа Teplyk зараз зникне. Поверніть телефон у домашній Wi-Fi і відкрийте http://teplyk.local",goneT:"Схоже, Теплик підключився",goneH:"Мережа Teplyk зникла. Поверніть телефон у домашній Wi-Fi і відкрийте http://teplyk.local. Якщо Teplyk-XXXX з’явиться знову — підключіться до нього і спробуйте ще раз.",failT:"Не вдалося підключитися до «%s»",ePass:"Схоже, неправильний пароль. Перевірте його (великі й малі літери мають значення).",eNo:"Плата не бачить цієї мережі. Вона далеко, вимкнена або працює лише на 5 ГГц — Теплику потрібні 2,4 ГГц.",eTime:"Роутер не відповів вчасно. Спробуйте ще раз.",eOther:"Помилка підключення (код %s).",kept:"Попередня мережа не змінилась.",retry:"Спробувати ще раз",std:"Стандартна сторінка налаштування",lang:"EN"},
en:{sub:"Connect Teplyk to your home Wi-Fi",nets:"Networks nearby",rf:"Refresh list",scan:"Looking for networks nearby…",scanH:"This takes up to 30 seconds, please wait.",again:"Search again",none:"No networks found. Make sure the router is on and nearby, then search again.",other:"Other network (type the name)",ssid:"Network name",pass:"Wi-Fi password",save:"Connect",pick:"Choose a network",open:"open",tryT:"Connecting to “%s”…",tryH:"This takes up to 20 seconds. If this window closes by itself, Teplyk is connected: switch your phone back to home Wi-Fi and open http://teplyk.local",okT:"Connected to “%s”",okH:"The Teplyk network is about to disappear. Switch your phone back to home Wi-Fi and open http://teplyk.local",goneT:"Teplyk seems to be connected",goneH:"The Teplyk network is gone. Switch your phone back to home Wi-Fi and open http://teplyk.local. If Teplyk-XXXX shows up again, join it and try again.",failT:"Could not connect to “%s”",ePass:"The password looks wrong. Check it (upper and lower case matter).",eNo:"The board can’t see this network. It is too far, off, or 5 GHz only — Teplyk needs 2.4 GHz.",eTime:"The router did not answer in time. Try again.",eOther:"Connection error (code %s).",kept:"The previous network was not changed.",retry:"Try again",std:"Standard setup page",lang:"UA"}};
var sel="",$=function(i){return document.getElementById(i)},nets=[];
function tx(){var t=T[L];document.documentElement.lang=L;$("sub").textContent=t.sub;$("tNets").textContent=t.nets;$("other").textContent=t.other;$("ssid").placeholder=t.ssid;$("tPass").textContent=t.pass;$("save").textContent=t.save;$("retry").textContent=t.retry;$("std").textContent=t.std;$("lg").textContent=t.lang;$("rf").title=t.rf;$("rf").setAttribute("aria-label",t.rf);draw()}
function bars(r){var n=r>-55?4:r>-65?3:r>-75?2:1,s='<span class="bars">';for(var i=1;i<=4;i++)s+='<i class="'+(i<=n?"f":"")+'" style="height:'+(i*3+2)+'px"></i>';return s+"</span>"}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function draw(){var t=T[L],h="";$("rf").classList.toggle("hide",!(nets&&nets.length));if(nets===null)h='<div class="scan"><span class="spin"></span><div><div>'+t.scan+'</div><div class="hint" style="margin:2px 0 0">'+t.scanH+"</div></div></div>";
else if(!nets.length)h='<div class="hint" style="margin:4px 0 10px">'+t.none+'</div><button class="again" onclick="refresh()">↻ '+t.again+"</button>";
else nets.forEach(function(n,i){h+='<button class="net'+(n.ssid===sel?" sel":"")+'" data-i="'+i+'"><span class="n">'+esc(n.ssid)+"</span>"+(n.lock?"🔒":'<span class="l">'+t.open+"</span>")+bars(n.rssi)+"</button>"});
$("nets").innerHTML=h;Array.prototype.forEach.call(document.querySelectorAll(".net"),function(b){b.onclick=function(){sel=nets[+b.dataset.i].ssid;$("ssid").classList.add("hide");$("ssid").value="";draw();$("psk").focus()}})}
var tries=0,tm=0,gen=0;
function load(g){if(g!==undefined&&g!==gen)return;g=gen;clearTimeout(tm);fetch("/config.json",{cache:"no-store"}).then(function(r){return r.json()}).then(function(j){var m={};(j.aps||[]).forEach(function(a){if(a.ssid&&(!m[a.ssid]||m[a.ssid].rssi<a.rssi))m[a.ssid]=a});
var l=Object.keys(m).map(function(k){return m[k]}).sort(function(a,b){return b.rssi-a.rssi});tries++;if(!l.length&&(tries==1||tries==8))scan();
if(g!==gen)return;if(l.length||tries>12){nets=l;draw()}else if(nets===null)draw();tm=setTimeout(function(){load(g)},l.length?15000:3000)}).catch(function(){tries++;tm=setTimeout(function(){load(g)},3000)})}
function scan(){return fetch("/scan",{cache:"no-store"}).catch(function(){})}
function refresh(){gen++;tries=0;nets=null;draw();clearTimeout(tm);scan().then(function(){var g=gen;tm=setTimeout(function(){load(g)},4000)})}
$("lg").onclick=function(){L=L=="uk"?"en":"uk";try{localStorage.setItem("lang",L)}catch(e){}tx()};
$("other").onclick=function(){sel="";$("ssid").classList.remove("hide");$("ssid").focus();draw()};
var cur="",st=0,lastOk=0;
function show(icon,t,h,retry){$("form").classList.add("hide");$("ok").classList.remove("hide");$("okI").innerHTML=icon;$("okT").textContent=t;$("okH").textContent=h;$("retry").classList.toggle("hide",!retry)}
function why(r){var t=T[L];if([2,15,202,204].indexOf(r)>=0)return t.ePass;if([201,210,211].indexOf(r)>=0)return t.eNo;if(r==0||r==200||r==8)return t.eTime;return t.eOther.replace("%s",r)}
function poll(g){if(g!==st)return;fetch("/status",{cache:"no-store"}).then(function(r){return r.json()}).then(function(j){if(g!==st)return;lastOk=Date.now();var t=T[L];
if(j.s=="ok"){show("✓",t.okT.replace("%s",cur),t.okH,0);return}
if(j.s=="fail"){show("✕",t.failT.replace("%s",cur),why(j.r)+" "+t.kept,1);return}
setTimeout(function(){poll(g)},1500)}).catch(function(){if(g!==st)return;if(Date.now()-lastOk>20000){var t=T[L];show("✓",t.goneT,t.goneH,0);return}setTimeout(function(){poll(g)},1500)})}
$("save").onclick=function(){var s=$("ssid").classList.contains("hide")?sel:$("ssid").value.trim();if(!s){$("hint").textContent=T[L].pick;return}
var t=T[L];cur=s;st++;var g=st;lastOk=Date.now();$("save").disabled=true;show('<span class="spin" style="width:34px;height:34px"></span>',t.tryT.replace("%s",s),t.tryH,0);
fetch("/wifisave?ssid="+encodeURIComponent(s)+"&psk="+encodeURIComponent($("psk").value),{cache:"no-store"}).catch(function(){}).then(function(){setTimeout(function(){poll(g)},2500)})};
$("retry").onclick=function(){st++;$("ok").classList.add("hide");$("form").classList.remove("hide");$("save").disabled=false;$("psk").value="";$("hint").textContent="";$("psk").focus()};
$("rf").onclick=refresh;
nets=null;tx();load();
</script></body></html>)HTML";

// Спроба підключення зі сторінки (визначення нижче)
inline void wifi_try_begin(const std::string &ssid, const std::string &psk);
inline std::string wifi_try_status();
inline void request_scan();
inline bool wifi_try_busy();

// Віддає нашу сторінку замість стандартної, поки працює точка доступу.
class SetupPage : public AsyncWebHandler {
 public:
  bool canHandle(AsyncWebServerRequest *request) const override {
    auto *cp = captive_portal::global_captive_portal;
    if (cp == nullptr || !cp->is_active() || request->method() != HTTP_GET)
      return false;
    char url_buf[AsyncWebServerRequest::URL_BUF_SIZE];
    StringRef url = request->url_to(url_buf);
    // штатні адреси ESPHome: список мереж і запасна сторінка
    return !(url == "/config.json" || url == "/setup");
  }
  void handleRequest(AsyncWebServerRequest *request) override {
    char url_buf[AsyncWebServerRequest::URL_BUF_SIZE];
    StringRef url = request->url_to(url_buf);
    if (url == "/scan") {  // кнопка «Шукати ще раз»: новий пошук мереж на платі
      // У режимі налаштування плата весь час пробує підключитись до «порожньої» мережі,
      // а під час спроби ESP-IDF не дає шукати мережі — тому спершу обриваємо спробу.
      if (!wifi_try_busy()) esp_wifi_disconnect();
      request_scan();  // сам пошук запускає основний цикл
      request->send(200, "text/plain", "ok");
      return;
    }
    if (url == "/wifisave") {  // спробувати мережу; зберегти лише якщо підключились
      if (!request->hasArg("ssid")) { request->send(400, "text/plain", "ssid"); return; }
      std::string ssid = request->arg("ssid");
      std::string psk = request->hasArg("psk") ? std::string(request->arg("psk")) : std::string();
      wifi_try_begin(ssid, psk);
      request->send(200, "text/plain", "ok");
      return;
    }
    if (url == "/status") {  // стан спроби для сторінки
      std::string js = wifi_try_status();
      request->send(200, "application/json", js.c_str());
      return;
    }
    auto *resp = request->beginResponse(200, "text/html", reinterpret_cast<const uint8_t *>(SETUP_HTML),
                                        sizeof(SETUP_HTML) - 1);
    resp->addHeader("Cache-Control", "no-store");
    request->send(resp);
  }
};

// ---- Режим налаштування за кнопкою BOOT ----
// Прапорець переживає програмний перезапуск (RTC-пам'ять), але не вимкнення живлення.
static RTC_NOINIT_ATTR uint32_t setup_req;
static const uint32_t SETUP_MAGIC = 0x7E91A5C3;
static bool setup_mode = false;
static uint32_t setup_until = 0;  // коли вийти з режиму налаштування (millis)
static const gpio_num_t LED_PIN = GPIO_NUM_8;  // синій світлодіод ESP32-C3 Super Mini (горить на 0)

// Натиснули BOOT на 3 с: увійти (або вийти) з режиму налаштування через перезапуск.
inline void request_setup_mode() {
  setup_req = setup_mode ? 0 : SETUP_MAGIC;
  ESP_LOGW("setup", setup_mode ? "Вихід з режиму налаштування" : "Режим налаштування Wi-Fi: перезапуск");
  App.safe_reboot();
}

// Підмінити мережу в пам'яті на неіснуючу: плата не підключається і тримає точку доступу.
inline void use_dummy_sta() {
  wifi::WiFiAP none;
  none.set_ssid("teplyk-setup-mode");  // такої мережі немає
  none.set_password("teplyk-none-0000");
  wifi::global_wifi_component->set_sta(none);
}

inline void enter_setup_mode() {
  setup_mode = true;
  setup_until = millis() + 10UL * 60UL * 1000UL;
  gpio_reset_pin(LED_PIN);
  gpio_set_direction(LED_PIN, GPIO_MODE_OUTPUT);
}

// Викликати одразу після старту Wi-Fi (on_boot priority 200).
// Справжня мережа підміняється на неіснуючу лише в пам'яті: пристрій не може
// підключитись, і ESPHome за 1 с сам піднімає точку доступу зі сторінкою.
// Збережені налаштування Wi-Fi не чіпаємо.
inline void begin_setup_mode_if_requested() {
  if (setup_req != SETUP_MAGIC) { setup_req = 0; return; }
  setup_req = 0;
  enter_setup_mode();
  auto *w = wifi::global_wifi_component;
  use_dummy_sta();
  w->set_ap_timeout(1000);
  w->set_keep_scan_results(true);  // список мереж для сторінки налаштування
  esp_wifi_disconnect();  // обірвати спробу підключення до справжньої мережі
  w->start_scanning();
  ESP_LOGW("setup", "Режим налаштування Wi-Fi: точка доступу на 10 хв");
}

// ---- Спроба підключення зі сторінки налаштування ----
// Нову мережу пробуємо БЕЗ збереження. Зберігаємо лише після успішного підключення,
// тож неправильний пароль не затирає робочу мережу.
enum TryState : uint8_t { TRY_IDLE, TRY_CONNECTING, TRY_OK, TRY_FAIL, TRY_PENDING };
static volatile uint8_t try_state = TRY_IDLE;
static volatile uint8_t try_reason = 0;   // остання причина відключення з ESP-IDF
static volatile uint8_t try_fails = 0;
static uint32_t try_start = 0;
static volatile bool scan_req = false;  // «шукати мережі» зі сторінки (виконує основний цикл)
static std::string try_ssid, try_psk;
static uint32_t ok_at = 0;  // коли зі сторінки налаштування вдалося підключитись

static void on_sta_disconnected(void *, esp_event_base_t, int32_t, void *data) {
  if (try_state != TRY_CONNECTING) return;
  auto *ev = static_cast<wifi_event_sta_disconnected_t *>(data);
  if (ev->reason == WIFI_REASON_ASSOC_LEAVE) return;  // це ми самі обірвали попередню спробу
  try_reason = ev->reason;
  try_fails = try_fails + 1;
}

inline void wifi_try_begin(const std::string &ssid, const std::string &psk) {
  static bool hooked = false;
  if (!hooked) {
    esp_event_handler_register(WIFI_EVENT, WIFI_EVENT_STA_DISCONNECTED, &on_sta_disconnected, nullptr);
    hooked = true;
  }
  try_ssid = ssid;
  try_psk = psk;
  try_reason = 0;
  try_fails = 0;
  try_start = millis();
  try_state = TRY_PENDING;  // саме підключення запустить основний цикл (wifi_try_tick)
  esp_wifi_disconnect();    // обірвати поточну спробу; за ~0.5 с підключаємось до нової мережі
}

inline void request_scan() { scan_req = true; }
inline bool wifi_try_busy() { return try_state == TRY_CONNECTING || try_state == TRY_PENDING; }

inline std::string wifi_try_status() {
  static const char *names[] = {"idle", "try", "ok", "fail", "try"};
  std::string js = "{\"s\":\"";
  js += names[try_state];
  js += "\",\"r\":" + std::to_string((int) try_reason) + "}";
  return js;
}

// Для банера на teplyk.local: «мережа|мітка» протягом 30 хв після налаштування, інакше порожньо.
inline std::string setup_result() {
  if (ok_at == 0 || millis() - ok_at > 30UL * 60UL * 1000UL) return "";
  return try_ssid + "|" + std::to_string(ok_at);
}

static bool auth_reason(uint8_t r) {  // схоже на неправильний пароль
  return r == 2 || r == 15 || r == 202 || r == 204;
}

// Підключитись до вибраної мережі одразу на потрібний канал і точку (BSSID) з останнього
// пошуку: ESP-IDF не сканує всі канали заново, тож підключення займає 1–3 с замість 10+.
inline void wifi_try_connect_now() {
  auto *w = wifi::global_wifi_component;
  wifi::WiFiAP ap;
  ap.set_ssid(try_ssid.c_str());
  ap.set_password(try_psk.c_str());
  int best = -1000;
  for (auto &r : w->get_scan_result()) {
    if (std::string(r.get_ssid().c_str()) != try_ssid || r.get_rssi() <= best) continue;
    best = r.get_rssi();
    ap.set_bssid(r.get_bssid());
    ap.set_channel(r.get_channel());
  }
  w->set_sta(ap);  // лише в пам'яті, без збереження
  try_reason = 0;
  try_fails = 0;
  try_start = millis();
  try_state = TRY_CONNECTING;
  w->start_connecting(ap);
  if (setup_mode) setup_until = millis() + 10UL * 60UL * 1000UL;
  ESP_LOGI("setup", "Пробую мережу «%s»%s", try_ssid.c_str(), best > -1000 ? " (канал і точка з пошуку)" : "");
}

inline void wifi_try_tick() {
  auto *w = wifi::global_wifi_component;
  if (scan_req) {
    scan_req = false;
    if (try_state != TRY_CONNECTING && try_state != TRY_PENDING) w->start_scanning();
  }
  if (try_state == TRY_PENDING) {
    if (millis() - try_start >= 400) wifi_try_connect_now();
    return;
  }
  if (try_state != TRY_CONNECTING) return;
  if (w->is_connected()) {
    w->save_wifi_sta(try_ssid, try_psk);  // тепер зберігаємо
    try_state = TRY_OK;
    ok_at = millis() | 1;
    ESP_LOGI("setup", "Підключено до «%s», мережу збережено", try_ssid.c_str());
    return;
  }
  uint32_t el = millis() - try_start;
  bool fail = (try_fails >= 1 && auth_reason(try_reason)) || (try_fails >= 3 && el > 10000) || el > 25000;
  if (!fail) return;
  try_state = TRY_FAIL;
  ESP_LOGW("setup", "Не вдалося підключитися до «%s», причина %u", try_ssid.c_str(), (unsigned) try_reason);
  // Повернути «порожню» мережу: точка доступу лишається, збережена мережа не змінилась.
  use_dummy_sta();
  esp_wifi_disconnect();
  w->start_scanning();
  if (!setup_mode) enter_setup_mode();  // через 10 хв перезапуск у збережену мережу
}

// Кожні 0.5 с: блимаємо світлодіодом; вихід з режиму після підключення
// або через 10 хв без нових налаштувань.
inline void setup_mode_tick() {
  wifi_try_tick();
  if (!setup_mode) return;
  static bool led = false;
  if (wifi::global_wifi_component->is_connected()) {  // зберегли нову мережу і підключились
    setup_mode = false;
    gpio_set_level(LED_PIN, 1);
    ESP_LOGI("setup", "Wi-Fi налаштовано, режим налаштування завершено");
    return;
  }
  led = !led;
  gpio_set_level(LED_PIN, led ? 0 : 1);
  if (try_state != TRY_CONNECTING && (int32_t) (millis() - setup_until) > 0) {
    ESP_LOGW("setup", "10 хв без налаштувань — повертаюсь у свою мережу");
    App.safe_reboot();
  }
}

inline void install_setup_page() {
  static SetupPage page;
  web_server_base::global_web_server_base->add_handler_without_auth(&page);
}

}  // namespace teplyk
}  // namespace esphome

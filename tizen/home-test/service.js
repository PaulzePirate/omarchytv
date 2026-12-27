// Short-lived check using only Tizen application contexts and public input APIs.
var last = "", timer, ticks = 0, targets = {"org.tizen.netflix-app":"netflix","org.tizen.tv-viewer":"viewer"};
function emit(code) {
  try {
    var req = require("http").get("BRIDGE_URL/home-test/" + code, function(r){r.resume();});
    req.on("error", function(){});
  } catch(e) {}
  try {
    tizen.messageport.requestRemoteMessagePort("OmHomeTest.Check", "CHECK")
      .sendMessage([{key:"check", value:code}]);
  } catch(e) {}
}
function scan() {
  try {
    tizen.application.getAppsContext(function(list) {
      var state = ["hub","store","netflix","viewer"].map(function(k) {
        return list.some(function(a){if (!a) return false;
          var id=String(a.appId||"");
          if(k==="store" && /samsungapps|tizenstore/i.test(id))return true;
          if(k==="hub" && /smarthub|eden|launcher/i.test(id))return true;
          if(k==="netflix" && /netflix/i.test(id))return true;
          return targets[id] === k;}) ? "1" : "0";
      }).join("");
      if (last !== state) emit("contexts-"+state);
      last = state;
    }, function(){if (!last) emit("contexts-denied"); last="error";});
  } catch(e) {if (!last) emit("contexts-error");last="error";}
}
module.exports.onStart = function () {
  emit("service-ready");
  try {
    if (typeof document === "undefined" || !tizen.tvinputdevice) emit("no-service-dom");
    else {
      tizen.tvinputdevice.registerKey("ColorF0Red");
      document.addEventListener("keydown",function(e){if(e.keyCode===403)emit("service-red");});
      emit("service-listening");
    }
  } catch(e){emit("service-no-input");}
  timer=setInterval(function(){
    if (++ticks >= 240) {clearInterval(timer);tizen.application.getCurrentApplication().exit();return;}
    if(ticks%8===0)emit("heartbeat");
    if(ticks%2===0)scan();
  },750);
};
module.exports.onRequest = function () {};
module.exports.onExit = function () { clearInterval(timer); };

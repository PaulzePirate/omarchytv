var opening = false;
var result=document.getElementById("result"), netflix="org.tizen.netflix-app", port;
function report(code){
  if (!/^[a-z0-9-]{1,32}$/.test(code)) return;
  try {
    var req=new XMLHttpRequest();
    req.open("GET","BRIDGE_URL/home-test/"+code); req.send();
  }catch(e){}
}
document.addEventListener("visibilitychange",function(){report(document.hidden?"hidden":"visible");});
document.addEventListener("keydown",function(e){
  if(e.keyCode===403){report(document.hidden?"hidden-red":"visible-red");result.textContent="Red received. Press Select (center square) to open Netflix.";}
  if(e.keyCode===13 && !opening) {
    opening = true;
    result.textContent = 'Opening Netflix…';
    setTimeout(function(){
      opening = false;
      if(!document.hidden)result.textContent='Still here? Press Back and use the Netflix tile in OmarchyTV.';
    },5000);
    report("open-request");
    setTimeout(function(){tizen.application.launch(netflix,function(){report("netflix-start");},function(){report("netflix-failed");});},400);
  }
  if(e.keyCode===10009)tizen.application.launch("OmarchyTV0.OmarchyTV");
});
try { tizen.tvinputdevice.registerKey("ColorF0Red");report("red-registered"); } catch(e){report("red-denied");}
tizen.application.getAppsInfo(function(apps){
  apps.forEach(function(a){if(/^netflix$/i.test(a.name))netflix=a.id;});
  result.textContent=netflix?"Press Red, then Select (center square) to open Netflix.":"Netflix not detected. Press Home.";
});
port=tizen.messageport.requestLocalMessagePort("CHECK");
port.addMessagePortListener(function(data,sender){
  if(sender && sender.appId!=="OmHomeTest.Checker")return;
  report("ui-"+data[0].value);
});
tizen.application.launch("OmHomeTest.Checker",function(){report("started");},function(){report("denied");});

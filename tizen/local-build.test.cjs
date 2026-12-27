const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(__dirname + '/../webos/app/app.js', 'utf8');
function section(first, last) {
  const a = source.indexOf(first), b = source.indexOf(last, a);
  assert.ok(a >= 0 && b > a);
  return source.slice(a,b);
}
test('Use the installed Samsung version and keep the shared fallback', () => {
  const code = section('  var APP_VERSION', '  var DATA =');
  const window = {OMARCHY_PLATFORM:'tizen', tizen:{application:{
    getCurrentApplication:()=>({appInfo:{version:'9.8.7'}})
  }}};
  assert.equal(vm.runInNewContext(code+'APP_VERSION',{window}), '9.8.7');
  assert.equal(vm.runInNewContext(code+'APP_VERSION',{window:{}}),
    JSON.parse(fs.readFileSync(__dirname+'/../webos/app/appinfo.json')).version);
});
test('Seed preferences once and preserve later remote changes', () => {
  let saved = JSON.stringify({theme:'tokyo'});
  const context = {DEFAULT_CFG:{},window:{OMARCHY_PLATFORM:'tizen',
    OMARCHY_TV_PRESET:{id:'example',settings:{tempUnit:'F'}}},
    localStorage:{getItem:()=>saved,setItem:(key,v)=>{saved=v;}}};
  const run = () => vm.runInNewContext(section('  var cfg = Object.assign({}, DEFAULT_CFG)', '  try {\n    var radioPrefs')+'cfg',context);
  assert.equal(run().tempUnit,'F');
  assert.equal(run().theme,'tokyo');
  saved=JSON.stringify({...JSON.parse(saved),tempUnit:'C'});
  assert.equal(run().tempUnit,'C');
});
test('Shortcuts are optional and installed native tiles win', () => {
  const window = {};
  const list=vm.runInNewContext(section('  function tizenIconPath', '  function setTizenApps')+'tizenAppList',{window,LG_APPS:[]});
  const prime={name:'Prime Video',id:'prime',tizenId:'org.tizen.primevideo'};
  assert.equal(list([prime]).length,1);
  window.OMARCHY_STREAM_SHORTCUTS=true;
  const apps=list([prime]);
  assert.deepEqual(Array.from(apps,x=>x.id),['prime','youtube','hbomax']);
  assert.equal(apps[0].streamShortcut,undefined);
  assert.equal(apps[1].streamShortcut.name,'YouTube');
});

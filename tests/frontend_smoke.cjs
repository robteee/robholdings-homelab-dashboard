// Lightweight render smoke for the synthetic fixture, NOT a browser/layout test.
const {readFileSync} = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const src = readFileSync("dashboard/homelab/app.js","utf8");
const fixture = JSON.parse(readFileSync("dashboard/homelab/demo.json","utf8"));
const elements = new Map();
const make = () => ({
    textContent:"", innerHTML:"", className:"", hidden:false, value:"all",
    children: [{},{},{querySelector:()=>({textContent:""})}],
    addEventListener:(name,fn)=>{}, setAttribute:(name,value)=>{}, removeAttribute:()=>{}
});
const get = key => elements.has(key)?elements.get(key):(elements.set(key,make()),elements.get(key));
const context = vm.createContext({
    console, URL, URLSearchParams, Date, Math, Number, String, Object, Array, Promise, setTimeout, clearTimeout,
    window:{HOMELAB_PREVIEW_DATA:fixture,addEventListener:()=>{}},
    document:{getElementById:get,querySelector:get},
    location:{href:"file:///tmp/HomeLab.html",pathname:"/tmp/HomeLab.html",search:"",hash:"#overview"},
});
vm.runInContext(src,context);
assert.match(get("mode").textContent,/Synthetic preview/);
assert.equal(get("command-layout").hidden,false);
assert.equal(get("compact-layout").hidden,true);
assert.equal(get("overview-title").textContent,"Command center");
assert.match(get("command-network-nodes").innerHTML,/Building gateway/);
assert.match(get("command-service-nodes").innerHTML,/Jellyfin/);
assert.match(get("command-host-label").textContent,/BobbyOS/);
assert.match(get("command-status").textContent,/Synthetic/);
assert.match(get("command-performance").innerHTML,/mini-bars/);
assert.match(get("command-inspector-content").innerHTML,/Example readings/);
vm.runInContext('selectCommandNode("service-0")',context);
assert.match(get("command-inspector-content").innerHTML,/Jellyfin/);
assert.match(get("command-inspector-content").innerHTML,/HTTP GET/);
vm.runInContext('selectCommandNode("router")',context);
assert.match(get("command-inspector-content").innerHTML,/Firmware/);
vm.runInContext('setOverviewMode("compact")',context);
assert.equal(get("command-layout").hidden,true);
assert.equal(get("compact-layout").hidden,false);
assert.equal(get("overview-title").textContent,"System overview");
vm.runInContext('setOverviewMode("command")',context);
assert.equal(get("command-layout").hidden,false);
assert.equal(get("compact-layout").hidden,true);

assert.match(get("metrics").innerHTML,/24%/);
assert.match(get("service-table").innerHTML,/Jellyfin/);
assert.match(get("traffic-list").innerHTML,/Demo firewall/);
assert.match(get("notice").textContent,/not your actual network/);
assert.match(get("telemetry-content").innerHTML,/Host uptime/);
assert.match(get("telemetry-content").innerHTML,/VRAM/);
assert.match(get("telemetry-state").textContent,/Synthetic/);
assert.match(get("setup-items").innerHTML,/LAN addressing/);
assert.match(get("setup-items").innerHTML,/CGNAT status/);
assert.match(get("setup-items").innerHTML,/router_revision/);
assert.match(get("setup-items").innerHTML,/DNS resolver/);
assert.match(get("setup-progress").textContent,/Preview only/);
get("service-filter").value="unreachable"; vm.runInContext("renderServices()",context);
assert.match(get("service-table").innerHTML,/Minecraft/);
assert.doesNotMatch(get("service-table").innerHTML,/Jellyfin/);
for (const name of ["overview","services","network","traffic","activity","setup"]){
    context.location.hash="#"+name;
    vm.runInContext("route()",context);
    assert.equal(get("view-"+name).hidden,false);
    assert.equal(get("crumb").textContent[0],name[0].toUpperCase());
}
assert.equal(vm.runInContext('esc("<script>")',context),"&lt;script&gt;");
context.location.hash="#overview";
vm.runInContext("route()",context);
// Mock a canvas context to verify only healthy relationships emit pulses.
const pulses=[];
const canvasCtx={clearRect(){},beginPath(){},moveTo(){},bezierCurveTo(){},setLineDash(){},stroke(){},arc(x,y){pulses.push([x,y]);},fill(){}};
context.mockCtx=canvasCtx;
vm.runInContext(`commandGeometry={ctx:mockCtx,width:300,height:200,edges:["healthy","unreachable","inventory"].map((state,index)=>({state,selected:false,a:{x:0,y:index*40},b:{x:200,y:index*40},p1:{x:80,y:index*40},p2:{x:120,y:index*40}}))};drawCommandConnections(100)`,context);
assert.equal(pulses.length,1);
assert.equal(Math.round(pulses[0][1]),0);
console.log("Frontend fixture render smoke passed (mock DOM only, not visual/browser verification).");

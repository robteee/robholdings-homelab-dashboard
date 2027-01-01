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
console.log("Frontend fixture render smoke passed (mock DOM only, not visual/browser verification).");

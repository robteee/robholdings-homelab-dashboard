/* HomeLab v0.1. Adapted from the MIT My HomeLab starter kit: same-origin
 * observation polling, separate NOC views and D3 orthographic threat-map pattern.
 * Upstream: Playback71/homelab-dashboard-starter-kit; retained under LICENSE. */
"use strict";
const $ = id => document.getElementById(id);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const embedded = window.HOMELAB_PREVIEW_DATA || null;
const demo = Boolean(embedded) || new URLSearchParams(location.search).get("demo") === "1";
const api = new URL("../../api/v1/snapshot", location.href);
const viewNames = {overview:"Overview",services:"Services",network:"Network",traffic:"Traffic",activity:"Activity",setup:"Setup"};
const labels = {healthy:"Healthy",unreachable:"Unreachable",unconfigured:"Not configured",unavailable:"Unavailable",stale:"Stale",preview:"Preview"};
const defaultData = {mode:"live",host_label:"Windows host",system:{},network:{inventory:{}},services:[],history:[],events:[],traffic:{observations:[]},observed_at:null,interval_seconds:15};
let data = defaultData, refreshing = false, failed = false, pollTimer = null, globe = null;
const num = n => typeof n === "number" && Number.isFinite(n);
const round = n => Math.round(n*10)/10;
const validPercent = n => num(n)&&n>=0&&n<=100;
const percent = n => validPercent(n) ? round(n)+"%" : "—";
const mbps = n => num(n)&&n>=0 ? round(n)+" Mb/s" : "—";
const bytes = n => num(n)&&n>=0 ? (n>=1e12 ? (n/1e12).toFixed(2)+" TB" : (n/1e9).toFixed(1)+" GB") : "—";
const time = dt => dt && Number.isFinite(Date.parse(dt)) ? new Date(dt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit",second:"2-digit"}) : "—";
const dateTime = dt => dt && Number.isFinite(Date.parse(dt)) ? new Date(dt).toLocaleString() : "—";
const pct = (used,total) => num(used)&&num(total)&&total>0&&used>=0&&used<=total ? Math.round(100*used/total) : null;
const empty = text => '<div class="empty">'+esc(text)+'</div>';
const pill = state => '<span class="pill '+(labels[state]?state:"muted")+'">'+esc(labels[state]||state)+'</span>';
const meter = n => '<div class="meter '+(n>=95?"bad":n>=85?"warn":"")+'"><span style="width:'+(validPercent(n)?n:0)+'%"></span></div>';
const stale = () => !demo && (failed || (data.observed_at && Date.now()-Date.parse(data.observed_at) > Math.max(60000, (Number(data.interval_seconds)||15)*3000)));
const serviceState = s => stale() && s.status!=="unconfigured" ? "stale" : (labels[s.status] ? s.status : "unavailable");
const details = rows => rows.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v??"Not configured")+'</dd></div>').join("");
function metric(label,value,meta,n){
  return '<section class="metric"><div class="metric-top"><span>'+esc(label)+'</span><span>'+esc(stale()?"Stale":value==="—"?"Unavailable":demo?"Example":"Observed")+'</span></div><div class="value">'+esc(value)+'</div><div class="meta">'+esc(meta)+'</div>'+meter(n)+'</section>';
}
function renderStatus(){
  let state=demo?"preview":stale()?"stale":data.observed_at?(data.collector_error?"unavailable":"healthy"):"unavailable";
  $("mode").className="pill "+state;
  $("mode").textContent=demo?"Synthetic preview":stale()?"Data stale":data.observed_at?(data.collector_error?"Collector limited":"Local observations"):"Waiting for collector";
  $("side-dot").className="dot "+(state==="healthy"?"good":"warn");
  $("side-status").textContent=demo?"Preview mode":state==="healthy"?"Collector connected":stale()?"Data stale":"Collector limited";
  $("mode-link").hidden=Boolean(embedded);
  $("mode-link").textContent=demo?"Live mode":"Preview";
  $("mode-link").href=(demo?location.pathname:location.pathname+"?demo=1")+(location.hash||"#overview");
  const notice=$("notice");
  const message=demo?"Synthetic preview — readings, services and traffic observations are examples, not your actual network.":failed?"Collector request failed. Any retained readings are stale; try Refresh or start the local service.":stale()?"Observation is stale. Displayed readings are last known, not current.":data.collector_error||(!data.observed_at?"Waiting for the first collector observation.":"");
  notice.textContent=message; notice.hidden=!message;
  $("host-line").textContent=(data.host_label||"Windows host")+" · "+(data.system?.cpu_name||"Host telemetry");
  $("last-seen").textContent=data.observed_at?(demo?"Example timestamp":dateTime(data.observed_at)):"Not observed";
}
function renderOverview(){
  const s=data.system||{}, m=s.memory||{}, g=s.gpu||{}, vol=s.volumes||[], mp=pct(m.used_bytes,m.total_bytes);
  const temp=num(g.temperature_c)?round(g.temperature_c)+"°C · ":"";
  const gpum=(num(g.used_mib)&&num(g.total_mib))?round(g.used_mib/1024)+" / "+round(g.total_mib/1024)+" GiB VRAM":"VRAM unavailable";
  const total=vol.reduce((sum,d)=>sum+(num(d.total_bytes)?d.total_bytes:0),0), free=vol.reduce((sum,d)=>sum+(num(d.free_bytes)?d.free_bytes:0),0), used=pct(total-free,total);
  $("metrics").innerHTML=metric("CPU",percent(s.cpu_percent),s.cpu_name||"Processor utilization",s.cpu_percent)+metric("Memory",percent(mp),num(m.total_bytes)?bytes(m.used_bytes)+" / "+bytes(m.total_bytes):"RAM usage",mp)+metric("GPU",percent(g.utilization),temp+(g.name||"GPU utilization"),g.utilization)+metric("Storage",percent(used),total?bytes(free)+" free · "+bytes(total)+" total":"Fixed volumes unavailable",used);
  $("volume-count").textContent=vol.length?vol.length+" volumes":"Unavailable";
  $("disks").innerHTML=vol.length?vol.map(d=>'<div class="disk"><div class="disk-head"><strong>'+esc(d.name)+'</strong><span>'+esc(bytes(d.free_bytes))+' free / '+esc(bytes(d.total_bytes))+'</span></div>'+meter(pct(d.total_bytes-d.free_bytes,d.total_bytes))+'</div>').join(""):empty("No mounted-volume readings yet.");
  const visible=(data.services||[]).slice(0,5);
  $("service-summary").innerHTML=visible.length?visible.map(s=>'<div class="row-item"><div><strong>'+esc(s.name)+'</strong><small>'+esc(s.method||"Local check")+'</small></div>'+pill(serviceState(s))+'</div>').join(""):empty("No services configured. See Setup.");
  const n=data.network||{};
  $("interface-label").textContent=n.interface?(n.interface+" · physical interface"):"Physical interface · not selected";
  $("rx").textContent=mbps(n.rx_mbps); $("tx").textContent=mbps(n.tx_mbps);
  renderChart(data.history||[]);
  const gpuMetric=$("metrics").children[2]; if(g.name){gpuMetric.title=gpum;gpuMetric.querySelector(".meta").textContent=temp+gpum;}
}
function renderChart(hist){
  const target=$("history-chart");
  if(hist.length<2||!hist.some(h=>["cpu","ram","gpu"].some(k=>validPercent(h[k])))){target.innerHTML=empty("At least two observations are needed to draw history.");return;}
  const recent=hist.slice(-120), W=620,H=218,left=40,right=14,top=10,bottom=32,plotW=W-left-right,plotH=H-top-bottom;
  let svg='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Recent CPU, memory and GPU utilization percentages">';
  for(const n of [0,25,50,75,100]){const y=top+(100-n)/100*plotH;svg+='<line x1="'+left+'" x2="'+(W-right)+'" y1="'+y+'" y2="'+y+'" stroke="#303841"/><text x="'+(left-8)+'" y="'+(y+4)+'" text-anchor="end" fill="#a1a8b2" font-size="12">'+n+'%</text>';}
  for(const [k,color] of [["cpu","#17d9c9"],["ram","#62a9fa"],["gpu","#b8a2fb"]]){
    let path="",connected=false;
    recent.forEach((h,i)=>{if(!validPercent(h[k])){connected=false;return;}const x=left+i/(recent.length-1)*plotW,y=top+(100-h[k])/100*plotH;path+=(connected?"L":"M")+x.toFixed(2)+","+y.toFixed(2)+" ";connected=true;});
    svg+='<path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  svg+='<text x="'+left+'" y="'+(H-6)+'" fill="#a1a8b2" font-size="12">'+esc(demo?"Earlier sample":time(recent[0].at))+'</text><text x="'+(W-right)+'" y="'+(H-6)+'" text-anchor="end" fill="#a1a8b2" font-size="12">'+esc(demo?"Latest sample":time(recent.at(-1).at))+'</text></svg>';
  target.innerHTML=svg;
}
function renderServices(){
  const filter=$("service-filter").value;
  const services=(data.services||[]).filter(s=>filter==="all"||(filter==="unavailable"?["unavailable","stale"].includes(serviceState(s)):serviceState(s)===filter));
  $("service-table").innerHTML=services.length?'<div class="table-scroll"><table><thead><tr><th>Service</th><th>Status</th><th>Check</th><th>Latency</th><th>Last check</th><th>Remote</th></tr></thead><tbody>'+services.map(s=>'<tr><td><strong>'+esc(s.name)+'</strong></td><td>'+pill(serviceState(s))+'</td><td>'+esc(s.method||"—")+'</td><td>'+esc(num(s.latency_ms)?s.latency_ms+" ms":"—")+'</td><td>'+esc(demo?(s.checked_at?"Example":"—"):time(s.checked_at))+'</td><td>Not measured</td></tr>').join("")+'</tbody></table></div>':empty("No matching services.");
}
function renderNetwork(){
  const n=data.network||{}, i=n.inventory||{}, fields=[["Internet / ISP",i.isp],["Access equipment",i.access_equipment],["Router",i.router_model],["Monitoring host",data.host_label]];
  $("topology").innerHTML=fields.map(([name,desc],idx)=>(idx?'<div class="arrow" aria-hidden="true">→</div>':"")+'<div class="node"><h3>'+esc(name)+'</h3><p>'+esc(desc||"Not configured")+'</p>'+pill(desc?"Documented":"unconfigured")+'</div>').join("");
  $("network-details").innerHTML=details([["ISP",i.isp],["Access equipment",i.access_equipment],["Router",i.router_model],["Firmware",i.router_firmware],["CGNAT",i.cgnat],["WAN address type",i.wan_address_type],["Selected interface",n.interface],["Active physical candidates",(n.candidates||[]).join(", ")||null],["Receive rate",mbps(n.rx_mbps)],["Transmit rate",mbps(n.tx_mbps)]]);
  $("remote-details").innerHTML=[["Tailscale",i.tailscale],["VPN",i.vpn],["Tunnel",i.tunnel]].map(([name,desc])=>'<div class="row-item"><div><strong>'+name+'</strong><small>'+esc(desc||"Not configured")+'</small></div>'+pill("Not measured")+'</div>').join("");
}
function renderTraffic(){
  const t=data.traffic||{}, observations=t.observations||[];
  $("traffic-source").textContent=t.source||"No event source configured";
  $("traffic-count").textContent=t.source?observations.length+" events":"No source";
  $("traffic-list").innerHTML=observations.length?observations.map(e=>'<div class="row-item"><div><strong>'+esc(e.region)+'</strong><small>'+esc(e.source)+" · "+esc(e.kind)+'</small></div>'+pill("Example")+'</div>').join(""):empty("No observations available. A verified firewall or DNS source is required.");
  $("map-note").textContent=demo?"Illustrative arcs to a fictional destination. Not actual blocked connections.":"No live firewall or DNS adapter is connected. No traffic or threat counts are inferred.";
  if(globe){globe.observations=demo?observations:[];globe.draw();}
}
function renderEvents(){
  const events=data.events||[];
  $("events").innerHTML=data.event_error?empty(data.event_error):events.length?events.map(e=>'<div class="event"><span class="dot '+(e.after==="healthy"?"good":"warn")+'"></span><div><strong>'+esc(e.service)+'</strong><small>'+esc(labels[e.before]||e.before)+' → '+esc(labels[e.after]||e.after)+'</small></div><time>'+esc(demo?"Example event":dateTime(e.at))+'</time></div>').join(""):empty("No recorded status transitions. Initial observations are not outages.");
}
function renderSetup(){
  const n=data.network||{}, i=n.inventory||{}, services=data.services||[];
  const entries=[
    ["Windows telemetry","CPU, RAM, graphics and fixed volumes",data.observed_at&&!data.collector_error&&!stale()? "Observed":"Pending"],
    ["Physical network interface","Choose an active physical NIC if more than one is present",n.interface?"Selected":"Pending"],
    ["Router details","Model, firmware and access equipment",i.router_model&&i.router_firmware&&i.access_equipment?"Documented":"Pending"],
    ["CGNAT and WAN type","Document privacy-safe address type, not actual addresses",i.cgnat&&i.wan_address_type?"Documented":"Pending"],
    ["Local service endpoints","Only explicitly configured loopback health checks",services.some(s=>s.status!=="unconfigured")?"Configured":"Pending"],
    ["Remote reachability","Independent vantage point not implemented","Deferred"],
    ["Firewall / DNS observations","Verified source adapter not implemented","Deferred"],
    ["Private deployment","Loopback only; LAN/Tailscale access requires review","Loopback only"]
  ];
  $("setup-items").innerHTML=entries.map(([title,desc,status])=>'<div class="setup-item"><div><strong>'+esc(title)+'</strong><small>'+esc(desc)+'</small></div>'+pill(demo&&["Observed","Selected","Documented","Configured"].includes(status)?"Example":status)+'</div>').join("");
}
function render(){renderStatus();renderOverview();renderServices();renderNetwork();renderTraffic();renderEvents();renderSetup();}
async function initGlobe(){
  if(globe)return;
  if(!window.d3||!window.topojson){$("globe").innerHTML=empty("Globe assets unavailable.");return;}
  try {
    let world=window.HOMELAB_PREVIEW_WORLD;
    if(!world){const response=await fetch("../data/world-110m.json");if(!response.ok)throw new Error("map unavailable");world=await response.json();}
    const countries=topojson.feature(world,world.objects.countries);
    const width=640,height=480, scale=210;
    const projection=d3.geoOrthographic().translate([width/2,height/2]).scale(scale).clipAngle(90).rotate([70,-20]);
    const path=d3.geoPath(projection), svg=d3.select("#globe").append("svg").attr("viewBox","0 0 "+width+" "+height).attr("role","img").attr("aria-label","Rotatable world globe");
    svg.append("path").datum({type:"Sphere"}).attr("fill","#101e25").attr("stroke","#416068").attr("stroke-width",1.5);
    const sphere=svg.select("path");
    const grid=svg.append("path").datum(d3.geoGraticule10()).attr("fill","none").attr("stroke","#28424a").attr("stroke-width",.65);
    const land=svg.append("g").selectAll("path").data(countries.features).join("path").attr("fill","#243b43").attr("stroke","#45616a").attr("stroke-width",.6);
    const arcs=svg.append("g"), dots=svg.append("g");
    globe={observations:demo?(data.traffic?.observations||[]):[],draw(){
      sphere.attr("d",path);grid.attr("d",path);land.attr("d",path);
      const events=this.observations.filter(e=>Array.isArray(e.from)&&e.from.length===2&&Array.isArray(e.to)&&e.to.length===2&&[...e.from,...e.to].every(num));
      // Great-circle interpolation and horizon clipping adapted from upstream menaces.html.
      arcs.selectAll("path").data(events).join("path").attr("d",e=>{const interpolate=d3.geoInterpolate(e.from,e.to);return path({type:"LineString",coordinates:Array.from({length:33},(_,i)=>interpolate(i/32))});}).attr("fill","none").attr("stroke","#17d9c9").attr("stroke-width",1.9).attr("opacity",.8);
      const points=events.flatMap(e=>[e.from,e.to]);
      dots.selectAll("path").data(points).join("path").attr("d",p=>path({type:"Point",coordinates:p})).attr("fill","#ffca81").attr("stroke","#0c1014").attr("stroke-width",.6);
    }};
    const shift=(x,y)=>{const r=projection.rotate();projection.rotate([r[0]+x,Math.max(-80,Math.min(80,r[1]+y))]);globe.draw();};
    svg.call(d3.drag().on("drag",e=>shift(e.dx*.35,-e.dy*.35)));
    $("globe-left").onclick=()=>shift(-25,0);$("globe-right").onclick=()=>shift(25,0);
    $("globe-reset").onclick=()=>{projection.rotate([70,-20]);globe.draw();};globe.draw();
  } catch { $("globe").innerHTML=empty("World map could not load."); }
}
function route(){
  const selected=location.hash.slice(1);
  const name=Object.hasOwn(viewNames,selected)?selected:"overview";
  Object.keys(viewNames).forEach(v=>{$("view-"+v).hidden=v!==name;const link=document.querySelector('[data-view="'+v+'"]');if(v===name)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");});
  $("crumb").textContent=viewNames[name];
  $("mode-link").href=(demo?location.pathname:location.pathname+"?demo=1")+"#"+name;
  if(name==="traffic")initGlobe();
}
async function refresh(){
  if(refreshing)return;
  refreshing=true;$("refresh").disabled=true;clearTimeout(pollTimer);
  try{
    let next=embedded;
    if(!next){const res=await fetch(demo?"demo.json":api,{cache:"no-store",signal:AbortSignal.timeout(8000)});if(!res.ok)throw new Error("unavailable");next=await res.json();}
    if(next.mode!==(demo?"demo":"live")||!next.system||!Array.isArray(next.services)||!Array.isArray(next.history))throw new Error("invalid snapshot");
    data=next;failed=false;
  }catch{failed=true;}
  finally{
    refreshing=false;$("refresh").disabled=false;render();
    if(!demo)pollTimer=setTimeout(refresh, Math.max(10000, Math.min(120000,(data.interval_seconds||15)*1000)));
  }
}
$("year").textContent=new Date().getFullYear();
if(embedded)document.querySelector(".setup-help a").href="#overview";
$("refresh").addEventListener("click",refresh);
$("service-filter").addEventListener("change",renderServices);
window.addEventListener("hashchange",route);
render();route();refresh();

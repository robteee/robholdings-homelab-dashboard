# HomeLab v0.1.0 — first implementation

HomeLab is a RobHoldings infrastructure project based on [Playback71's MIT HomeLab starter kit](https://github.com/Playback71/homelab-dashboard-starter-kit). The upstream kit and its LICENSE are retained. This branch adds an isolated Windows-first dashboard rather than deploying unrelated NAS, Proxmox, pfSense, n8n, or firewall integrations. The existing starter pages remain reference material; no upstream workflows are executed by the v0.1 server.

## Start or preview

1. Check out this branch (or download its ZIP), extract it, and keep its folder structure intact.
2. With Python 3.10+ installed, double-click **Preview HomeLab.cmd** for synthetic data, or **Start HomeLab.cmd** to collect from Windows. No package install, administrative privileges, Docker, or PowerShell interaction is required. The built-in Windows PowerShell script is called internally, subject to local execution policy.
3. Open the browser at the URL the launcher prints (default: http://127.0.0.1:8765/dashboard/homelab/). Close the console or press Ctrl+C to stop.

For development or another platform, `python homelab-runtime/server.py --demo --open` serves the same preview. For an entirely offline synthetic HTML preview: `python homelab-runtime/build_preview.py homelab-runtime/local/HomeLab-preview.html`, then open the generated HTML in a modern browser. The offline build embeds only the tracked demo data and map assets. It cannot collect live metrics.

## What is implemented

- A branded, responsive overview, services, network inventory, traffic globe, activity and setup views, with canonical HomeLab assets from `robholdings-brand`.
- Command center is the default overview: a data-bound network / host / services diagram, selectable node inspector, service-health distribution, recent performance and activity, and an explicit disconnected local AI status. A Compact switch keeps the original metric panels accessible. The dark technical grid and concentric host rings are original styling; animated connection markers indicate healthy local checks, not packet movement. Pulses stop off-view or on hidden tabs and respect reduced-motion settings.
- Persistent, collapsible instrumentation strip across every view: utilization rings for CPU/RAM/GPU/VRAM, GPU temperature, host network rates and uptime. Uptime comes from the Windows OS boot timestamp; missing values remain unavailable.
- Actionable Setup checklist grouped by first run, service endpoints, network inventory and later integrations. Each task states what to confirm, where to find it, which local config field is relevant, and the current observation or inventory status. Preview statuses are examples, not verified completion.
- One cached read-only observation every 15 seconds by default: Windows CPU and RAM, fixed-volume capacity, NVIDIA GPU utilization, temperature and VRAM (when `nvidia-smi` is available), and receive/transmit rate from one physical adapter. If more than one active adapter exists, choose by name in the local config. No sum of physical and tunnel traffic.
- Optional local HTTP GET / TCP connect health checks with explicit scope and timing; no automatic port probing, sign-in, remote reachability or vendor administrative API. HTTP accepts a 2xx response without following redirects; TCP confirms a reachable socket, not application health.
- Last-observed timestamps, unavailable and stale states, non-overlapping polling, a recent in-memory trend (up to 120 readings) with gaps for missing data, and bounded SQLite service transitions (30 days, at most 2,000 rows; newest 100 shown). Initial observations and unconfigured services are not outages.
- The upstream D3 + TopoJSON world geometry and great-circle projection pattern are reused in the Traffic view. Synthetic observations are labeled as such, and live mode has no arcs or counts until a verified event source exists. DNS queries are not equivalent to firewall blocks. No IP geolocation or third-party requests are made by the collector.
- Loopback-only, allowlisted static files and GET snapshot API. Local config, SQLite, source code, the upstream Nginx example, and unrelated pages are not served. No CORS, remote binding or automatic service/router changes.

## Fill in the gaps (local only)

Starting live mode creates `homelab-runtime/local/config.json` from `config.example.json` if absent. All values are optional except the sampling interval. **Edit local/config.json only**, then restart the server. Stay with numeric loopback service endpoints for v0.1; remote/private-LAN access requires a later security review.

Example checks (illustrative ports only; confirm on the actual machine before enabling):
```json
{"name":"Example media server","check":{"type":"http","url":"http://127.0.0.1:8096/health"}}
```
```json
{"name":"Example game server","check":{"type":"tcp","host":"127.0.0.1","port":25565}}
```

- Set host label and which active physical interface to measure. The observed NIC candidates appear under Network.
- Confirm ISP/access equipment, router model/revision/firmware, DNS resolver, CGNAT and WAN address **type** (do not enter actual public/private addresses in inventory text), and the roles of Tailscale, VPN and tunnel. The topology is documented inventory, not automatically discovered or a verified dependency graph.
- Confirm services, loopback addresses, ports and safe health routes. No checks enabled by default. Never enter credentials or sensitive URL parameters; this version deliberately does not support them.
- Confirm backup targets separately. Disk capacity is not SMART health, backup success, or physical-disk mapping.
- Measure native collector overhead during idle, gaming and media playback. Windows PowerShell policies, NVIDIA tooling and adapter selection need onsite validation.
- Docker/WSL2 setup is a separate project milestone. Running the initial collector natively preserves actual Windows metrics rather than reporting the container's system view.

## Development verification

- `python -m unittest discover -s tests -v`: config validation, no configured default endpoints, NIC rate/reset handling, persisted transitions, loopback TCP availability, read-only web boundary and resource allowlist.
- `node --check dashboard/homelab/app.js`: JS syntax.
- `node tests/frontend_smoke.cjs`: synthetic fixture rendering, setup details and instrumentation strip (mock DOM, not a browser).
- Optional browser smoke test: run the demo server, install Playwright and a compatible Chromium in a test environment, set `CHROMIUM_PATH` if necessary, run `python tests/browser_smoke.py`. Test-only tooling is not a runtime dependency.
- Actual Windows telemetry, execution-policy compatibility, local service endpoints, browser rendering and native launcher still require verification. No Windows installation or production deployment is claimed.

## UI roadmap

The command-center pass builds an immersive but original visual hierarchy using verified observations (or clearly synthetic preview data), an interactive inventory map, compact mode, and a persistent telemetry strip. The map shows relationships rather than verified routes or packets. Mobile retains readable selectable nodes and hides the decorative connection canvas when stacked vertically. No AI models or agent activity are simulated in live mode. Once native telemetry and endpoints are verified, extend the map with real adapters, optional documented topology, source-labeled network/security events and local-model status. Respect reduced motion and keep the compact view for everyday monitoring.

## Next milestone

1. Review the preview and confirm UI and branding.
2. Validate live CPU/RAM/GPU/storage on BobbyOS, identify adapter, confirm sample interval and overhead.
3. Configure one service at a time from verified endpoints. Test outage and recovery.
4. Fill network inventory, distinguish local from independent remote reachability under CGNAT, then determine whether the router exposes a useful read-only interface.
5. Integrate real DNS or firewall event source only if available; design safe retention, provenance and location resolution.
6. Verify responsive mobile UX and private tailnet access as v0.1 acceptance requirements (see below). Add alerting, Docker/Kuma/n8n/AI reports after core measurements work.

## Mobile and private access — v0.1 acceptance requirements

- One responsive web frontend, not a dedicated mobile app. At 375–430 CSS px portrait widths, cards stack in useful priority order; no horizontal page scroll, clipped metrics, tiny controls or hover-only interactions. Charts and topology fit their container; secondary telemetry can collapse. Verify Safari on an actual iPhone, landscape orientation, and desktop/laptop browsers; retain reduced-motion support.
- Keep the local collector/API on loopback. Evaluate a private Tailscale Serve HTTPS reverse proxy, subject to local version and access-policy verification; restrict access to authorized tailnet devices/users. No Funnel, public route, WAN port forwarding, or unrestricted LAN binding. Test from iPhone and laptop, including over cellular with Tailscale, and verify non-tailnet access is rejected. Document actual URL and settings locally only. No live Tailscale changes are implied by this plan.
- Traffic/spam monitoring and crawler analytics are HomeLab features, not separate apps. Start with verified host/router/DNS or authorized web access logs; distinguish crawler identity confidence, traffic sources, and actual confirmed blocks. Aggregate rather than expose raw identifiers; no fabricated threat events. Implement later after real sources and retention boundaries are verified.

No public dashboard, firewall/router changes, DNS changes, service migration or active external discovery are part of this version.

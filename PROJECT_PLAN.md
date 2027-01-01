## v0.1 implementation status — January 1, 2027

The isolated Windows-first implementation lives in `dashboard/homelab/` and `homelab-runtime/`, with the upstream Classic/Aurora/Light pages and workflow examples preserved. See [HOMELAB.md](HOMELAB.md) for current functionality, open checks and launcher. This implementation branch explicitly does not deploy or execute the original reference stack. The prior plan below is retained for context; newer implementation notes supersede its pre-implementation status. Live Windows collection, service endpoint verification and desktop/mobile browser review are still pending. Backend unit tests and JS syntax checks have passed; the local Chromium binary was unavailable in the development environment.

---

# Rob Holdings homelab dashboard project plan

## Audit scope

Read the local project `AGENTS.md`, global Codex `AGENTS.md`, `1_FILL_IN_FIRST.txt`, and `2_PROMPT_FOR_CLAUDE.txt` in full. The prior source review applies to the local tracked files: local `main`, the fork’s remote `main`, and upstream `HEAD` all resolved to `3912d6d`. The only reported working-tree entry before drafting was the untracked project `AGENTS.md`. Git required a command-scoped safe-directory setting for the share. No persistent Git configuration changed. The sample site, dashboard endpoints, collector candidates, and installed services remain untested.

## Upstream questionnaire

The filled questionnaire lives here as project context. The upstream questionnaire and prompt remain reference files.

| # | Question | Known answer and open details |
| --- | --- | --- |
| 1 | Router or firewall | TP-Link AXE95 / AXE7800, wired. Hardware revision, firmware, and read-only integration support are unconfirmed. |
| 2 | ISP and modem | CGNAT is documented. Provider, modem model, bridge mode, and DMZ are unknown. Ask only if needed for remote or outage diagnosis. |
| 3 | VPN | PIA and Tailscale are documented. Placement, active routes, and service-specific access are unconfirmed. Playit is documented separately as an access tool. |
| 4 | Servers or hypervisor | BobbyOs is the Windows desktop and home server with an i9-12900K, ASUS PRIME Z790-V WIFI, 32 GB DDR5-6000, and RTX 5080. Hypervisor and other hosts are unconfirmed. |
| 5 | NAS | NAS inventory unconfirmed. BobbyOs has two 2 TB NVMe and two 2 TB SATA SSDs documented. Larger media storage is planned. |
| 6 | Network gear | Documented router and wired connection. Managed switches, additional access points, and cameras are unknown. |
| 7 | Home automation | No confirmed information. |
| 8 | GPU for local AI | RTX 5080 is documented. Installed VRAM and whether Rob wants local AI remain unconfirmed. |
| 9 | Software already running | Jellyfin, Minecraft Java, Caddy, Playit, Tailscale, PIA, qBittorrent, and custom DNS are documented. Running state, endpoints, and versions need read-only verification. Jellyfin 12.4 was reported. Docker, n8n, Kuma, Grafana, Loki, and Glances are unconfirmed. |
| 10 | Dashboard host | Start with a loopback preview of this checkout. Production host and access scope remain open. |
| 11 | Phone access | Responsive iPhone Safari and laptop browser access over private Tailscale are requested; see HOMELAB.md for acceptance gates. |
| 12 | First priority | Browser-verified sample preview, followed by low-overhead Windows metrics, then selected service availability and latency. |
| 13 | One step at a time | Yes for manual steps when the result determines the next step. Use small, testable milestones. |
| 14 | Complete copy-paste files or blocks | No preference established. The current request is for direct editing of the plan in the workspace. |
| 15 | Per-file versions and full version log | Keep project documentation and milestone status current. Per-file version stamps and handing back a full log each time are unconfirmed preferences. Preserve generator version inputs and existing attribution. |
| 16 | Read-only checks and network risk | Yes. Seek approval before changing VPN, Caddy, firewall, router, or live services. Keep diagnostics read-only and within agreed scope. |
| 17 | Language | This conversation and the plan use English. A future report language is unconfirmed. |
| 18 | Experience level | Unspecified. Default to Windows and PowerShell instructions, label other shells and environments, and explain consequential tradeoffs. |
| 19 | Other preferences | Concise, direct, evidence-based guidance. Verify before claiming results. Preserve related implementation and unrelated work, keep installs minimal, and avoid disrupting gaming, media, or VPN routing. No visual preferences established. |

## Design and workflow decisions

- Follow Playback71’s sequence of inventory, adaptation, and small tests. Use the checklist in this plan as the repository progress record, updating it with verified decisions, installed versions where relevant, and remaining work. No separate Claude Project, memory, or TODO file is needed for this request.
- Preserve the same-origin boundary from the reference architecture. Keep credentials and upstream administrative endpoints server-side, bind the preview to loopback, and review authentication and binding before expanding access. Check files and screenshots for secrets, private addresses, hostnames, usernames, and location details before sharing. Prefer sanitized examples and sample screenshots.
- Use deterministic status rules. Model unavailable and stale readings explicitly. Base outage reasoning on confirmed dependencies, ordered observations, and measurement vantage points. Mark causes uncertain when observations cannot identify the failing link. Treat the upstream 30-day outage log as a reference pending a retention decision.
- If AI reporting is later requested, use timestamped verified facts and device descriptions, validate strict JSON with a diagnosis, up to two causes, read-only checks, suggestion, and a proposed fix with risk, and keep status independent of model output. Record system-specific rules when outputs fail and compare small local models on identical inputs before choosing one. Proposed fixes require human review and stay outside automated checks.
- Mobile access is requested for v0.1 validation. Evaluate the private Tailscale path only after confirming access policy and routing; retain loopback binding and avoid public exposure. Retain the upstream principle of private access without publishing monitoring endpoints.

## Repository map

| Files | Role and disposition |
| --- | --- |
| `README.md`, `INSTALL_EN.txt`, `1_FILL_IN_FIRST.txt`, `2_PROMPT_FOR_CLAUDE.txt` | Upstream overview, Linux/Docker installation recipe, infrastructure questionnaire, and Claude workflow. Use as reference. The Windows setup needs its own documented entry point. |
| `LICENSE`, `.gitignore` | MIT license and Playback71 attribution. Preserve both. Extend ignores when concrete local config or runtime output paths are chosen. |
| `dashboard/index.html`, `dashboard/js/{app,noc-cards,sante,echeances,acces-externe}.js` | Home page, NAS metrics, NOC shortcuts, NAS health, deadlines and external access. Reuse layout and generic renderers where their inputs fit. Replace the original data bindings incrementally. |
| `dashboard/supervision.html`, `dashboard/reseau.html` | Supervision and network views mapped to upstream Kuma monitor names/IDs, device types, and topology. Useful card and history UI once data bindings are adapted. |
| `dashboard/journal.html`, `dashboard/proxmox.html`, `dashboard/pfsense.html`, `dashboard/menaces.html` | AI report and events, virtualization, firewall metrics, and threat map. Retain as reference. Omit from active Rob Holdings navigation until there is a confirmed use and source. |
| `dashboard/documentation.html`, `dashboard/documents/VERSIONS.txt` | Document browser and revision log. Version-log rendering is reusable. The file list expects Nginx JSON autoindex at `/documents/`. |
| `dashboard/css/`, `dashboard/js/{clock,fit-page,style-switch,aurora,light,fit-page-aurora,fit-page-light}.js`, `dashboard/scripts/make_style.py` | Reusable styles, clock, responsive sizing, and theme switching. Classic HTML is canonical. The standard-library Python generator rewrites matching navigation, adds theme assets, and generates the Aurora and Light pages. |
| `dashboard/{echeances,sante-truenas,apps-updates}.json` | Example deadlines and restore tests, NAS pools/disks/tasks, and an application-update snapshot. The update example has nine checked apps and zero pending updates. The schemas and timestamps are upstream fixtures. |
| `dashboard/nginx-example/default.conf` | Linux static root, JSON document listing, and reverse-proxy aliases to upstream services. Useful reference for same-origin routes. Keep this example outside the served production tree. |
| `dashboard/js/lib/`, `dashboard/data/world-110m.json`, `screenshots/` | Vendored D3 v7, TopoJSON client and map topology for the threat view, plus README screenshots. |
| `n8n/` | Seven workflow exports for health summary, outage history, tunnels, morning report generation and serving, alerts, and threat map. The report includes scheduled/webhook entry points and data-table storage. Preserve as reference. |
| `android/` | Optional Kotlin WebView wrapper, documented in `android/README.md`. Requires an Android build toolchain, explicit dashboard URL and transport configuration. A browser is sufficient for the initial dashboard. |

## Infrastructure fit

| Upstream design | Rob Holdings inventory supplied in AGENTS.md | Plan |
| --- | --- | --- |
| Linux host or VM with Docker, Nginx, Glances on NAS hosts, Proxmox | BobbyOs runs Windows and also handles desktop, gaming, media, and servers. Listed hardware includes an i9-12900K, 32 GB RAM, RTX 5080, two NVMe SSDs and two SATA SSDs. | Use a loopback static preview. Evaluate native Windows counters and the installed NVIDIA tooling. Verify volumes and drive-to-volume mappings before choosing storage labels. |
| TrueNAS and Synology pools, backups and app/container monitoring | Jellyfin and qBittorrent are documented. Larger media storage is planned. Backup tooling, NAS, pool layout and container deployment are unconfirmed. | Display confirmed Windows volumes. Defer backup, disk-health, app-update and pool cards until their sources exist. |
| pfSense REST, Snort, Loki, UniFi Protect, switch chain | TP-Link AXE95 / AXE7800, wired networking and documented CGNAT. Managed switches, SNMP and router API access are unconfirmed. | Start with host interface counters. Add router/device data only after firmware and supported read-only interfaces are verified. |
| Kuma status page, Home Assistant, Nextcloud, Cloudflare tunnels and WireGuard | Jellyfin, Minecraft Java, Caddy, Playit, Tailscale, PIA, qBittorrent and custom DNS are documented. Running state, bindings, access paths and routing are unverified. | Use explicit service checks from confirmed vantage points. Keep local health and remote reachability separate. Confirm which access mechanism, if any, applies to each service. |
| Ollama on an RTX 3060 and n8n report/alert workflows | RTX 5080 is documented. Ollama, n8n, an alert destination and an AI reporting requirement are unconfirmed. | Defer these integrations. GPU utilization and temperature can be evaluated independently. |

## Reuse and dependencies

- Preview needs a browser and a static HTTP server bound to loopback with `dashboard/` as its document root. Use an available server. If Python 3 is already installed, its standard-library HTTP server is a possible preview option. Existing prebuilt HTML requires no generator, package install, API, database or container.
- Reuse the Classic, Aurora and Light layout, styles, clock and theme navigation as shipped for preview. Keep the existing generator and theme scripts for later edits. Python 3 is needed to use that generator, with no third-party packages.
- Browser assets include CDN Font Awesome in the pages and Google Fonts in Aurora. Restricted internet access can remove icons and fonts. D3 and TopoJSON are vendored for the threat map, outside the initial path.
- Live monitoring needs one approved lightweight Windows collector or an existing compatible endpoint, plus a same-origin static/API host or narrowly scoped relay. Evaluate PowerShell and Windows performance counters first. Treat `nvidia-smi` availability and supported fields as verification items. Choose a runtime after measuring overhead and confirming what is already installed.
- Docker, WSL, Linux, Nginx, Glances, Kuma, Proxmox, pfSense, UniFi, Loki/Grafana/Alloy, n8n, Ollama, MaxMind, AbuseIPDB, Home Assistant, Nextcloud and Android tooling are outside the initial dependency set. Keep their examples in the fork. Defer adoption unless a later feature has a confirmed requirement.

## Proposed configuration and code changes

| Phase | Relevant files | Change and why |
| --- | --- | --- |
| 1 | `dashboard/index.html`, `dashboard/index-{aurora,light}.html`, bundled JSON | Preview with existing files and an explicit loopback binding. Root-relative links and requests expect the dashboard at the origin root. Inspect network failures so upstream-only routes are distinguished from genuine preview defects. |
| 1 | `README.md`, `INSTALL_EN.txt`, `dashboard/README_DASHBOARD.txt` | Document a short Windows preview path after verifying it. Label the existing Linux install as upstream reference and remove any project-specific Claude prerequisite while preserving attribution. |
| 2 | New Windows collector and sanitized config example, with paths chosen after runtime selection. `.gitignore` and the chosen host config. | Collect CPU, RAM, volume free/total, GPU utilization/temperature and network transmit/receive using read-only sources. Keep per-machine config, endpoints, credentials and runtime output outside version control and the web root. Bind locally, alongside static content or through specific read-only routes. |
| 2 | `dashboard/index.html`, `dashboard/js/app.js`, `dashboard/js/noc-cards.js`, `dashboard/js/sante.js`, new shared metrics binding if needed | Replace one home-page metric path first. Retire the legacy random CPU/RAM renderer if its selectors are used. The current NAS scripts assume NAS schemas and the NOC traffic card assumes pfSense counters. Define explicit units, observation timestamps, sample/live status and unavailable/stale states. Cache a snapshot, bound requests and avoid overlapping polls. |
| 2 | `dashboard/index.html`, `dashboard/js/echeances.js`, `dashboard/echeances.json` | Label or hide sample deadlines and restore outcomes. Publish real entries only if confirmed and appropriate for every authorized dashboard viewer. Preserve the existing fields if retaining the renderer. |
| 2–3 | Classic navigation blocks and `dashboard/scripts/make_style.py` | Keep links for active views and regenerate both styles. The generator handles listed filenames and skips absent Classic pages. Update its page list if a new page is added. Verify the complete navigation in each style. |
| 3 | Collector config/check modules, `dashboard/supervision.html`, `dashboard/js/acces-externe.js`, `dashboard/js/noc-cards.js` | Add agreed health checks for Jellyfin, Minecraft Java and Caddy first. Replace fixed Kuma slug, IDs/names, unrelated devices, and tunnel/VPN assumptions. Choose explicit HTTP health, Minecraft protocol status, or TCP reachability per service and label the result. Remove the upstream browser-storage token/config flow from the active view, with authenticated requests handled server-side if required. |
| 3 | `dashboard/nginx-example/default.conf`, new host config, `dashboard/journal.html` | Keep Nginx as reference. Its sample uses broad prefixes, disabled upstream TLS verification in several relays, JSON autoindex and a POST workflow trigger. Configure only required read-only routes in the selected host. Keep `/lancer-scan` and upstream administration endpoints out of the active deployment. Existing Caddy can be considered after scope and approval are established. |
| 4 | `dashboard/reseau.html`, `dashboard/js/noc-cards.js` and any agreed router collector | Replace `CHAINE` and hard-coded network map with confirmed topology. Measure host traffic with interface counters. Add router telemetry or device discovery only where the actual router supports a read-only source and scope is agreed. |
| 5 | `dashboard/journal.html`, `dashboard/reseau.html`, `dashboard/documentation.html`, `dashboard/documents/VERSIONS.txt`, new history storage if approved | Reuse history and version-log UI where it fits. Add bounded retention and explicit outage transitions for confirmed checks. If documents are needed on a non-Nginx host, use a small explicit index and review each served file. Defer alerting until thresholds, recipients and a delivery path are agreed. |

## Compatibility and verification risks

- A plain static host serves bundled JSON but provides no relay responses. Preview both successful fixture requests and expected failures. `documentation.html` expects a JSON directory listing. A conventional HTML directory index won't satisfy that contract, though direct reads of `VERSIONS.txt` can still work.
- Home page Glances requests run every three seconds per NAS path. Network/NOC scripts have independent polling. Measure collector CPU time, request rate and browser load with multiple tabs and during gaming or media playback. Use one cached snapshot before increasing refresh frequency.
- The sample TrueNAS and app snapshots contain old timestamps. The deadline/restore fixture contains example outcomes. Audit stale handling, hard-coded values and fallback paths before presenting live status. `app.js` includes random CPU/RAM writes when matching DOM elements exist, and an HTTPS console message that does not test the actual scheme.
- Windows interface counters are cumulative and may reset. Use elapsed sample time, handle reset/reconnect, and confirm which physical or virtual interfaces to include. Playit, Tailscale and PIA can affect the path a check exercises. Avoid counting both physical and tunnel interfaces as equivalent traffic.
- A Windows volume’s capacity does not establish a physical drive’s health. GPU tools may omit values in some states or environments. Surface unavailable readings explicitly. Confirm Jellyfin’s current version and service addresses locally before binding checks.
- Browser-origin rules, mixed content and private credentials favor server-side checks on the dashboard’s origin. Browser localStorage is readable by scripts on that origin. Keep service tokens in local server config and expose only required status fields. Review access before enabling LAN or Tailscale use. CGNAT and tunnel configuration make external reachability a separate measurement.
- Upstream workflow exports contain infrastructure assumptions and a documented firewall write path in simulation mode. Leave workflows inactive for this project’s read-only scope. Keep external lookups, POST actions and live configuration changes out of the sample preview.

## Information to confirm

- Which view should be the default theme, and which cards should remain visible on the first live home page? Preview can proceed with the existing default.
- Confirm approved tailnet users/devices and private HTTPS access from iPhone and laptop. Keep loopback as the default until verified.
- Which Windows volumes and interfaces should be shown? Should physical NIC, Tailscale and PIA throughput be listed separately?
- Which services are currently running, and what are their approved local endpoint/port and acceptable read-only status check? Which Caddy routes are in scope?
- Which services need an independent external check, through which access path, and from what approved vantage point?
- What exact AXE95 hardware revision and firmware are installed? Is router/device monitoring important if the router exposes no suitable telemetry?
- Which polling overhead, freshness, outage retention and alert destination are acceptable? Is there an existing approved collector or monitor to reuse?

Share identifiers and secrets through ignored local configuration when required.

## Phased checklist

- [ ] **1. Run the starter dashboard with sample data.** Refresh the Git state before implementation. From the local checkout, serve `dashboard/` on loopback with available tooling. Open Classic, Aurora and Light in a browser. Verify static JSON, navigation and the version log. Record omitted assets and unavailable routes as observed. Stop the preview and document the verified steps.
- [ ] **2. Replace a small sample slice.** Measure read-only Windows collector candidates. Wire CPU and RAM first. Test repeated refresh, invalid response, stale data and collector downtime in all themes. Add disk, GPU and interface throughput after checking units, mappings and overhead. Update project progress when verified.
- [ ] **3. Add service checks.** Verify endpoints individually. Establish local Jellyfin, Minecraft and Caddy health and latency. Add remote reachability only where an independent approved check is possible. Retest affected views and navigation.
- [ ] **4. Investigate network visibility.** Confirm router firmware and documented read-only interfaces. Model the confirmed topology. Review any discovery scope in advance.
- [ ] **5. Add history and alerts.** Agree retention and failure thresholds. Verify transitions, collector restart, bounded storage and alert delivery before adding integrations.

## v0.1 additional acceptance gates (January 1, 2027)

- [ ] Verify portrait card stacking, readable telemetry, touch controls, charts and topology on iPhone Safari; desktop/laptop browsers remain supported.
- [ ] Verify private Tailscale access from authorized phone and laptop, including cellular, after security review; no public exposure.
- [ ] Future HomeLab traffic/spam and crawler analytics: use verified telemetry and authorized logs with clear provenance and retention. No separate dashboards/products.

See [HOMELAB.md](HOMELAB.md) for implementation status and exact release requirements.

## Progress at audit close

- [x] Read the local instructions and full upstream customization guides.
- [x] Check local Git identity and remote revisions, and map the upstream components to the documented Rob Holdings inventory.
- [ ] Launch and verify the sample dashboard. No runtime work was part of this audit.

## Source references

- [Fork README](https://github.com/robteee/robholdings-homelab-dashboard/blob/main/README.md)
- [Installation guide](https://github.com/robteee/robholdings-homelab-dashboard/blob/main/INSTALL_EN.txt)
- [Dashboard guide](https://github.com/robteee/robholdings-homelab-dashboard/blob/main/dashboard/README_DASHBOARD.txt)
- [Nginx example](https://github.com/robteee/robholdings-homelab-dashboard/blob/main/dashboard/nginx-example/default.conf)
- [Style generator](https://github.com/robteee/robholdings-homelab-dashboard/blob/main/dashboard/scripts/make_style.py)

# Rob Holdings — Homelab Dashboard

## Project purpose
Build a useful self-hosted dashboard for Rob Holdings infrastructure, starting from the existing starter kit rather than rebuilding from scratch.

- Fork: https://github.com/robteee/robholdings-homelab-dashboard
- Upstream: https://github.com/Playback71/homelab-dashboard-starter-kit
- Preserve upstream license and attribution. Replace Claude-specific workflow instructions with project-appropriate documentation as needed; no Claude dependency is intended.

## Existing starter kit
The upstream README describes HTML/CSS/JavaScript dashboard pages, Classic/Aurora/Light styles, sample data, Nginx relay examples, Python style generation, n8n workflows, Uptime Kuma, Glances, Ollama, and optional Android app. Verify the actual checkout before relying on these details. The upstream project is a reference implementation, not a turnkey installer. Classic pages are the documented source for generated style variants; inspect the generator before changing them.

## Known infrastructure (verify current state)
- BobbyOs: primary Windows desktop and existing home server; Intel Core i9-12900K, ASUS PRIME Z790-V WIFI, 32 GB DDR5-6000, NVIDIA RTX 5080.
- Storage: two 2 TB NVMe SSDs and two 2 TB SATA SSDs; larger media storage is planned, not assumed installed.
- Router: TP-Link AXE95 / AXE7800; wired connection. CGNAT is a known constraint. Do not assume pfSense, managed switches, SNMP support, or router API access.
- Existing services: Jellyfin (Windows server, recently reported version 12.4), Minecraft Java server, Caddy, Playit, Tailscale, Private Internet Access (PIA), qBittorrent, custom DNS. Verify endpoints and versions locally; do not assume every service is running.
- Existing subdomain labels include www, cat, status, and mc. Do not publish actual private addresses, hostnames, credentials, or tokens.
- The desktop is also used for gaming and media. Monitoring should have low overhead and avoid disrupting existing services or VPN routing.

## Milestones (in order)
1. Inspect the checkout, README, license, install guide, sample data and dashboard entry points. Run a local sample dashboard with minimal dependencies; verify in a browser. Do not install the entire upstream stack just to preview HTML.
2. Identify a simple Windows-compatible, read-only source for live CPU, RAM, disk capacity, GPU utilization/temperature, and network throughput. Replace a small subset of sample data and verify it refreshes correctly.
3. Add availability and latency checks for selected local services (Jellyfin, Minecraft, Caddy and others as confirmed). Distinguish local service health from remote reachability.
4. Investigate router/device discovery and network monitoring based on actual supported interfaces. Avoid pretending the TP-Link router exposes pfSense metrics.
5. Add history, outage logging, alerts, and additional pages incrementally. AI reports, n8n, Docker, threat maps and mobile apps are optional later features, not initial prerequisites.

## Architecture and security
- Prefer existing frontend and a small local data collector/API if needed. Evaluate PowerShell, Python or existing monitoring tools based on actual requirements; no framework choice is mandated yet.
- Start with localhost or private network access; do not expose monitoring or administrative endpoints publicly. Review authentication and binding before enabling remote access.
- Keep service checks read-only. Never change VPN, Caddy, firewall, router or live server settings without approval.
- Do not run broad network scans without agreeing on scope. Do not collect sensitive traffic contents or credentials.
- Keep sample and live data clearly distinguished. Missing metrics should show unavailable, not fabricated values. Include last update timestamps and stale-data indicators.
- Keep secrets server-side and out of frontend assets, logs, screenshots, commits and generated pages. Use ignored local config and sanitized examples.
- Avoid unnecessary polling and resource-heavy collectors; choose reasonable intervals and measure overhead.

## Current status
Fork created and cloned locally by Rob on December 6, 2026. No implementation or successful dashboard launch has been confirmed. Next action: inspect the local checkout and get the sample dashboard running. Update this section or a separate project progress document as milestones are verified.

## UI design and review

For authorized interface work, follow the approved RobHoldings brand kit and internal UI design workflow (use locally available approved assets and design tokens). Use these external references selectively:

- [Unslop](https://github.com/heydamir/unslop): primary design audit and visual refinement methodology; review its skill before use. It is not a runtime dependency. Credit Damir Sokolovsky if adapting/distributing its material (CC BY 4.0).
- [Open UI](https://github.com/21ar/open-ui): interaction and motion inspiration; adapt useful patterns to our own design rather than copying proprietary interfaces or assets.

Preserve existing features, approved branding, privacy/security, and project-specific constraints. Use clear hierarchy, consistent type and spacing, purposeful motion, useful states, accessible contrast, keyboard/touch support where relevant, and reduced-motion support. Avoid generic decorative UI and unnecessary framework or dependency changes. Audit first, propose substantial redesigns for approval, implement incrementally, and provide a working preview plus functional/visual verification before release; disclose anything untested. Use sanitized or synthetic preview data. Do not install external skills or execute third-party scripts automatically. These references do not authorize a redesign or override existing milestones and instructions.


## v0.1 implementation branch

`dashboard/homelab/` is the active Windows-first interface; `homelab-runtime/` provides the localhost server and native read-only Windows collector. Read `HOMELAB.md` for launch, tests, safety boundaries and open work. The original starter kit remains reference-only, including existing themes and workflows. Keep local config and SQLite under ignored `homelab-runtime/local/`; do not commit actual network identifiers or credentials. Do not expose the localhost API, execute upstream workflow exports, or claim actual router/traffic telemetry without a verified adapter. The new preview is synthetic and separate from live observations.

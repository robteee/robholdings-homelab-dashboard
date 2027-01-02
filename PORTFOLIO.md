# HomeLab — portfolio notes

Reviewed January 2, 2027. Public-facing copy candidates; verify release status before publishing. This is not a release approval.

## What it does

An infrastructure observability dashboard adapted for Windows-first monitoring from Playback71's MIT starter kit.

**Current status:** v0.1 implementation and preview in PR #1, not confirmed deployed; live telemetry and real mobile/private access pending.

## Five main features and technical challenges

1. **Windows-native telemetry** — The PR adds a cached read-only collector for CPU, RAM, storage, optional NVIDIA metrics and one selected physical network adapter.
2. **Service health versus reachability** — Explicit local HTTP/TCP checks distinguish what is measured from broader remote availability; missing or stale data remains visibly unknown.
3. **Interactive command center** — A selectable topology/inventory view, compact mode and persistent telemetry strip visualize measured or explicitly synthetic data; links do not claim packet paths.
4. **Reliable observation history** — Avoid overlapping polling, retain timestamped trends with gaps and bounded SQLite transitions; unconfigured services are not counted as outages.
5. **Safe deployment and responsive design** — Use a loopback-only allowlisted server; future private Tailscale access and iPhone testing must be validated. Traffic globe in live mode stays empty until a verified source exists.

## Showcase media

Use the synthetic command-center preview: select a node, navigate setup, show metric strip and mobile card stacking. Never reveal real network inventory, IPs or usage traces.

## Evidence and maintenance

[v0.1 PR #1](https://github.com/robteee/robholdings-homelab-dashboard/pull/1); upstream attribution remains. AI reports, threat analytics and private remote access are not verified Rob Holdings functionality.

Refresh these five points and verification status after meaningful releases. Separate implemented, tested, preview-only and planned functionality. Use only approved assets and sanitized/synthetic examples; no private data or credentials.

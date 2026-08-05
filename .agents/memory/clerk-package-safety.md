---
name: Clerk package safety window
description: Package-firewall behavior encountered while adding Clerk authentication.
---

When adding Clerk packages, the workspace package firewall may reject a stable release published too recently even when the registry reports it as latest. Prefer the latest mature release that satisfies the API instead of bypassing the workspace safety window.

**Why:** The firewall enforces a minimum release age to reduce supply-chain risk, and install failures can look like version-resolution errors.

**How to apply:** Check package publication times and pin a mature compatible version before running the workspace install again.
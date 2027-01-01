---
id: bm-req-session-ttl-sweep
type: requirement
ears: state
status: under_review
nature: technical
origin: explicit
confidence: 0.9
title: HTTP 模式過期 Session 定期掃描清理（24h TTL sweep）
sources:
  - path: docs/superwagui/specs/2027-01-01-v2.1-review-remediation-design.md
    startLine: 54
    endLine: 88
    digest: sha256:f6eb0518eac91
    certainty: static
edges:
  - type: derives_from
    to: bm-req-session
review:
  - at: 2027-01-01
    by: agent
    action: create
    note: "v2.1 SPEC_BINDING: bound from
      docs/superwagui/specs/2027-01-01-v2.1-review-remediation-design.md §2.1
      (R1)"
---

While the server runs in HTTP mode, every session whose inactivity exceeds the 24h TTL (same isExpired predicate as the lazy checks, createdAt refreshed by touchSession) shall be removed by a periodic hourly sweep, releasing it including its snapshots; the sweep shall not alter any observable tool or resource behavior, shall never hold the process open (unref'd timer), and shall be cleared on server close.
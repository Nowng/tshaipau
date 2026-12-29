---
id: bm-req-error-message-semantics
type: requirement
ears: event
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: When an error occurs, the system shall not add new error codes and shall
  distinguish the specific...
sources:
  - path: reports/live-test-v1.6-2026-12-29.md
    startLine: 102
    endLine: 106
    digest: sha256:5cc05a12a28d8ea8855da3d8471da79003e08f19b2a7d3f746e37e6488e268b0
    certainty: static
  - path: docs/superwagui/specs/2026-12-25-v1.1-polish-design.md
    startLine: 125
    endLine: 125
    digest: sha256:41e8deef0b976a48a4387d0befffe715bdf977fb0b252607acee198ca4ed1358
    certainty: static
  - path: docs/superwagui/specs/2026-12-29-v1.6.1-finalize-guard-design.md
    startLine: 57
    endLine: 113
    digest: sha256:ad110ca442ebca7958a37382ae9356062922b35ac864aff1da2f9c214010f12d
    certainty: static
edges: []
review:
  - at: 2026-12-29
    by: agent
    action: create
  - at: 2026-12-29
    by: agent
    action: transition
---

When an error occurs, the system shall not add new error codes and shall distinguish the specific cause via the message string: session gate failures shall return Session_Not_Found (handle does not exist), Session_Expired (TTL exceeded), or Session_No_Canvas (session exists but canvas not yet created) respectively (4003); report tool conflicts shall return Report_Already_Finalized (generate after finalize) or Report_Not_Generated (finalize before generate) respectively (4001).
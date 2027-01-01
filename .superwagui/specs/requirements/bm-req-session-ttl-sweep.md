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
    digest: sha256:f6eb0518eac9161371dbd8307140801317efc5015af94d029e34f74ee4a510bb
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
  - at: 2027-01-01
    by: agent
    action: note
    note: "v2.1 T1 落地（commit e94fd22）：session.ts 新增
      sweepExpiredSessions(now?)——純參數注入、沿用 isExpired .predicate、
      移除過期 session 含其 snapshots、活躍者保留；server.ts HTTP 模式每小時
      unref 定時掃描、close() 清除定時器無殘留；測試 tests/session.test.ts＋
      tests/transport-http.test.ts（過期移除含 snapshots、活躍保留、純參數
      注入、close 後無殘留，TDD RED→GREEN）。"
  - at: 2027-01-01
    by: agent
    action: note
    note: "v2.1 T5 verify re-cite：SPEC_BINDING 時 digest 誤錄為截斷
      13-hex（f6eb0518eac91），補正為完整值
      f6eb0518eac9161371dbd8307140801317efc5015af94d029e34f74ee4a510bb；
      design 文件內容未變、行 range 54–88 不變。"
---

While the server runs in HTTP mode, every session whose inactivity exceeds the 24h TTL (same isExpired predicate as the lazy checks, createdAt refreshed by touchSession) shall be removed by a periodic hourly sweep, releasing it including its snapshots; the sweep shall not alter any observable tool or resource behavior, shall never hold the process open (unref'd timer), and shall be cleared on server close.
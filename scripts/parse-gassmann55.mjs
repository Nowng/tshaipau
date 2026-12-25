#!/usr/bin/env node
/**
 * scripts/parse-gassmann55.mjs
 *
 * 將 `ideas/MCP 專用 55 種經典商業模式知識庫與知識圖譜 (55 Business Model Knowledge
 * Base & Graph).md` 解析為 `src/data/gassmann55.json`。
 *
 * 契約（controller rulings）：
 *  - 導出純函式 `parse(md)` 供測試使用；CLI（讀來源檔 → 寫 JSON → 列印報告）僅在
 *    被直接執行時啟用（import.meta.url vs process.argv[1] 比對）。
 *  - 冪等：相同輸入產生位元組相同的 JSON（確定性鍵序、2 空格縮排）。
 *  - CVC 價值鏈階段映射為顯式逐 PAT 表（CVC_MAP），非 regex 推測。
 *    階段 enum：Evaluate（試用/評估/比較/決策前）、Choose（選擇/組合/加購/客製）、
 *    Pay（付款/定價/金融/金流）、Use（使用/運行/消費）、Dispose（除役/回收/二手/租賃終端）。
 *    Mandated 錨點：PAT_01 含 Choose+Pay；PAT_18 含 Evaluate+Pay。
 *  - COMBINES_WELL_WITH / OPPOSITE_TO 邊須對稱（A 列 B ⇒ B 列 A），修補事件記錄至 stdout；
 *    EVOLVED_FROM 維持方向性。
 *  - 無法解析為既有 PAT id 的邊目標自 JSON 捨棄，但仍於報告中回報（不丟卡片）。
 */

import { readFileSync, writeFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_MD = resolve(
  REPO_ROOT,
  "ideas",
  "MCP 專用 55 種經典商業模式知識庫與知識圖譜 (55 Business Model Knowledge Base & Graph).md",
);
const OUT_JSON = resolve(REPO_ROOT, "src", "data", "gassmann55.json");

export const CVC_STAGES = ["Evaluate", "Choose", "Pay", "Use", "Dispose"];
const DIMENSIONS = ["Who", "What", "How", "Why"];
const EDGE_KEY_BY_TYPE = {
  COMBINES_WELL_WITH: "combines_well_with",
  OPPOSITE_TO: "opposite_to",
  EVOLVED_FROM: "evolved_from",
};
const SYMMETRIC_EDGE_KEYS = new Set(["combines_well_with", "opposite_to"]);

/**
 * CVC 價值鏈階段映射（逐 PAT 顯式表，依據各卡「核心概念」判斷其拆解的價值鏈階段）。
 * 每張卡 1–2 個階段；值域限 CVC_STAGES。
 */
export const CVC_MAP = {
  // —— 類別一：What（價值主張與產品服務創新）——
  PAT_01: ["Choose", "Pay"], // 附加功能/配件加購（Choose）＋單獨高額收費（Pay）［mandated 錨點］
  PAT_14: ["Evaluate", "Pay"], // 體驗作為決策前評估錨點（Evaluate）＋高溢價（Pay）
  PAT_15: ["Pay", "Use"], // 單一固定費用（Pay）＋無限次使用（Use）
  PAT_16: ["Pay", "Use"], // 拆分份額共同購買降低支付門檻（Pay）＋分時共享使用權（Use）
  PAT_30: ["Choose"], // 大規模客製：使用者選擇組合（Choose）
  PAT_31: ["Choose", "Pay"], // 簡配移除加購選項（Choose）＋最低價格（Pay）
  PAT_47: ["Choose"], // 一站式解決方案組合（Choose）
  PAT_53: ["Pay"], // 極高價格溢價定位（Pay）
  PAT_54: ["Choose"], // 使用者共創/客製設計（Choose）
  PAT_55: ["Choose"], // 合作夥伴選品貼牌（Choose）
  PAT_29: ["Pay"], // 內部資產包裝為獨立產品對外銷售（Pay）
  // —— 類別二：How（營運與價值鏈架構創新）——
  PAT_02: ["Pay"], // 成效佣金報酬（Pay）
  PAT_03: ["Evaluate"], // 重構比較/評估標準以反制競爭者（Evaluate）
  PAT_05: ["Pay"], // 非現金等值交換，繞開金流（Pay）
  PAT_09: ["Use"], // 群眾於使用/過程中參與任務（Use）
  PAT_22: ["Evaluate"], // 成分品牌成為購買前比較基準（Evaluate）
  PAT_23: ["Use"], // 全鏈路控制確保交付/運行品質（Use）
  PAT_24: ["Choose"], // 顧客選擇特定價值鏈層級的專業服務（Choose）
  PAT_32: ["Pay"], // 對外授權閒置技術變現（Pay）
  PAT_33: ["Evaluate", "Pay"], // 免費源碼降低評估門檻（Evaluate）＋企業級託管/支援收費（Pay）
  PAT_34: ["Use"], // 編排夥伴網絡確保交付/運行（Use）
  PAT_42: ["Pay"], // 同等性能更低成本 → 定價優勢（Pay）
  PAT_45: ["Use"], // 顧客於運行階段自助完成勞務（Use）
  PAT_46: ["Evaluate"], // 宿主門市人流＝決策前發現觸點（Evaluate）
  PAT_51: ["Dispose"], // 廢棄物收集、回收再造（Dispose）
  // —— 類別三：Why（收入與金融結構創新）——
  PAT_04: ["Pay"], // 競價動態定價（Pay）
  PAT_06: ["Pay"], // 先收款後付款/負營運資本（Pay）
  PAT_07: ["Choose"], // 交叉銷售互補產品加購（Choose）
  PAT_08: ["Pay"], // 預售集資（Pay）
  PAT_10: ["Choose"], // 忠誠度獎勵鎖定重複購買選擇（Choose）
  PAT_11: ["Pay"], // 零邊際成本重構定價/成本結構（Pay）
  PAT_18: ["Evaluate", "Pay"], // 免費基礎版試用（Evaluate）＋進階訂閱收費（Pay）［mandated 錨點］
  PAT_21: ["Pay"], // 使用者免費、第三方為注意力/數據買單（Pay）
  PAT_25: ["Pay"], // 數據變現（Pay）
  PAT_26: ["Pay"], // 授權金/權利金（Pay）
  PAT_27: ["Pay"], // 轉移成本鎖定長期重複收益（Pay）
  PAT_28: ["Choose"], // 長尾利基商品選擇累積（Choose）
  PAT_35: ["Pay", "Use"], // 按使用量計費（Pay）＋實際使用（Use）
  PAT_36: ["Pay"], // 買方自訂價格（Pay）
  PAT_38: ["Pay"], // 成果分潤計價（Pay）
  PAT_39: ["Choose", "Pay"], // 後續專用耗材加購（Choose）＋高毛利定價（Pay）
  PAT_40: ["Use", "Pay"], // 租用使用權（Use）＋降低初次資本投入/租金金流（Pay）
  PAT_41: ["Pay"], // 收入拆分/分潤（Pay）
  PAT_43: ["Pay"], // 交叉補貼：高價補貼免費（Pay）
  PAT_48: ["Pay", "Use"], // 定期付費（Pay）＋持續使用權（Use）
  // —— 類別四：Who（顧客與通路創新）——
  PAT_12: ["Choose"], // 直銷直達終端消費者選擇/成交（Choose）
  PAT_13: ["Choose"], // 電子商務線上選購成交（Choose）
  PAT_17: ["Pay"], // 加盟金與持續權利金（Pay）
  PAT_19: ["Choose"], // 拉動模式：依顧客實際即時訂單選擇（Choose）
  PAT_20: ["Use", "Pay"], // 零停機運行保證（Use）＋中斷賠償風險承擔（Pay）
  PAT_37: ["Choose"], // 平台讓個人之間直接選擇/交易（Choose）
  PAT_44: ["Pay"], // 低成本產品定價（Pay）
  PAT_49: ["Choose", "Pay"], // 一次購足豐富選擇（Choose）＋低價（Pay）
  PAT_50: ["Pay"], // 極低單價、負擔得起（Pay）
  PAT_52: ["Choose"], // 跨邊匹配：顧客選擇對應群體（Choose）
};

const CARD_RE = /^####\s+(\d+)\\?\.\s+(PAT(?:\\_[A-Za-z0-9]+)+)\s*\(([^)]+)\)\s*$/;
const FIELD_RE = /^\*\s+\*\*(中文名稱|英文名稱|4D\s*維度|核心概念|代表企業|圖譜關係)\*\*：(.*)$/;
const HEADER_RE = /^###\s*【類別[一二三四五六七八九十]+：.+?\((\w+)\s*Dimension\s*\\?-\s*(\d+)\s*Patterns\)】/;

const unescape = (s) => s.replace(/\\_/g, "_");

/** 剝離行尾頁碼引註（如 " 47, 105。"）。keepPeriod=true 時保留句號。 */
function stripCitations(v, keepPeriod) {
  const re = keepPeriod
    ? /\s*\d+(?:\s*[,，]\s*\d+)*\s*(。?)\s*$/
    : /\s*\d+(?:\s*[,，]\s*\d+)*\s*。?\s*$/;
  return v.replace(re, keepPeriod ? "$1" : "").trim();
}

/**
 * 純函式：解析 Markdown → { patterns, report }。
 * report.unresolved_edges / report.symmetry_repairs 供 CLI 列印；parse 本身不輸出。
 */
export function parse(md) {
  const lines = md.split(/\r?\n/);
  const cards = [];
  let current = null;

  for (const line of lines) {
    const cardMatch = line.match(CARD_RE);
    if (cardMatch) {
      const fullId = unescape(cardMatch[2]);
      const idMatch = fullId.match(/^(PAT_\d{2})_/);
      if (!idMatch) {
        throw new Error(`卡片標題 id 格式錯誤：${line}`);
      }
      current = {
        ord: Number(cardMatch[1]),
        full_id: fullId,
        pat_id: idMatch[1],
        header_names: cardMatch[3].split(/\s*\/\s*/),
        fields: {},
      };
      cards.push(current);
      continue;
    }
    if (/^#{1,6}\s/.test(line)) {
      current = null; // 任何標題終止當前卡片區塊
      continue;
    }
    if (!current) continue;
    const fieldMatch = line.match(FIELD_RE);
    if (fieldMatch) {
      const key = fieldMatch[1].replace(/\s+/g, "");
      current.fields[key] = fieldMatch[2].trimEnd();
    }
  }

  if (cards.length === 0) {
    throw new Error("未解析到任何模式卡（#### N. PAT_XX 區塊）");
  }

  // —— 逐卡組裝 ——
  const unresolvedEdges = [];
  const patterns = cards.map((c) => {
    const f = c.fields;
    const missing = ["中文名稱", "英文名稱", "4D維度", "核心概念", "代表企業"].filter(
      (k) => !f[k],
    );
    if (missing.length > 0) {
      throw new Error(`${c.pat_id} 缺少欄位：${missing.join("、")}`);
    }
    const dimension = f["4D維度"].split(/\s+/)[0];
    if (!DIMENSIONS.includes(dimension)) {
      throw new Error(`${c.pat_id} 4D 維度無法識別：${f["4D維度"]}`);
    }
    const stages = CVC_MAP[c.pat_id];
    if (!stages) {
      throw new Error(`${c.pat_id} 缺少 CVC_MAP 映射條目`);
    }
    if (
      stages.length < 1 ||
      stages.length > 2 ||
      stages.some((s) => !CVC_STAGES.includes(s))
    ) {
      throw new Error(`${c.pat_id} CVC_MAP 映射不合法：${JSON.stringify(stages)}`);
    }
    const companies = stripCitations(f["代表企業"], false)
      .split(/[、，,]/)
      .map((s) => s.replace(/[。\s]+$/, "").trim())
      .filter(Boolean);
    if (companies.length === 0) {
      throw new Error(`${c.pat_id} 代表企業解析為空`);
    }
    return {
      pat_id: c.pat_id,
      name_zh: f["中文名稱"].trim(),
      name_en: f["英文名稱"].trim(),
      dimension,
      core_concept: stripCitations(f["核心概念"], true),
      representative_companies: companies,
      decoupling_stages: [...stages],
      edges: { combines_well_with: [], opposite_to: [], evolved_from: [] },
      _card: c,
    };
  });

  // —— 邊解析（目標須精確解析為既有 PAT id，否則捨棄並回報）——
  const byFullId = new Map(patterns.map((p) => [p._card.full_id, p]));
  const byPatId = new Map(patterns.map((p) => [p.pat_id, p]));
  for (const p of patterns) {
    const raw = p._card.fields["圖譜關係"];
    if (!raw) continue;
    for (const segment of unescape(raw).split(/[；;]/)) {
      const seg = segment.trim();
      if (!seg) continue;
      const m = seg.match(
        /^(COMBINES_WELL_WITH|OPPOSITE_TO|EVOLVED_FROM)\s*➔\s*(.+?)\s*。?\s*$/,
      );
      if (!m) {
        throw new Error(`${p.pat_id} 圖譜關係無法解析片段：${seg}`);
      }
      const edgeKey = EDGE_KEY_BY_TYPE[m[1]];
      const targetRaw = m[2]
        .replace(/\s*\d+(?:\s*[,，]\s*\d+)*\s*。?\s*$/, "")
        .trim();
      const resolved = /^PAT_\d{2}(_[A-Za-z0-9]+)*$/.test(targetRaw)
        ? byFullId.get(targetRaw) ?? byPatId.get(targetRaw)
        : undefined;
      if (!resolved) {
        unresolvedEdges.push({
          pat_id: p.pat_id,
          edge_type: m[1],
          target: targetRaw,
        });
        continue;
      }
      const arr = p.edges[edgeKey];
      if (!arr.includes(resolved.pat_id)) arr.push(resolved.pat_id);
    }
  }

  // —— 對稱修補：CWW/OPP 邊 A 列 B 則補 B 列 A（EVOLVED_FROM 維持方向性）——
  const symmetryRepairs = [];
  const pending = [];
  for (const p of patterns) {
    for (const edgeKey of SYMMETRIC_EDGE_KEYS) {
      for (const target of [...p.edges[edgeKey]]) {
        const counterpart = byPatId.get(target);
        if (counterpart && !counterpart.edges[edgeKey].includes(p.pat_id)) {
          pending.push({ from: p, key: edgeKey, target });
        }
      }
    }
  }
  for (const { from, key, target } of pending) {
    byPatId.get(target).edges[key].push(from.pat_id);
    symmetryRepairs.push({ pat_id: from.pat_id, edge_key: key, target });
  }

  const report = { unresolved_edges: unresolvedEdges, symmetry_repairs: symmetryRepairs };
  const out = patterns.map(({ _card, ...rest }) => rest);
  return { patterns: out, report };
}

function main() {
  const md = readFileSync(SOURCE_MD, "utf8");
  const { patterns, report } = parse(md);

  // 卡片總數驗證（不丟卡；數目不符代表解析漏卡，立即失敗）
  if (patterns.length !== 55) {
    throw new Error(`解析到 ${patterns.length} 張卡，預期 55`);
  }

  // 類別標題宣稱數 vs 實際卡片數（51-vs-55 discrepancy）
  const claimed = {};
  for (const line of md.split(/\r?\n/)) {
    const m = line.match(HEADER_RE);
    if (m) claimed[m[1]] = Number(m[2]);
  }
  const claimedTotal = Object.values(claimed).reduce((a, b) => a + b, 0);
  const actual = {};
  for (const p of patterns) actual[p.dimension] = (actual[p.dimension] ?? 0) + 1;
  const actualTotal = patterns.length;

  const stageDist = {};
  for (const p of patterns) {
    for (const s of p.decoupling_stages) stageDist[s] = (stageDist[s] ?? 0) + 1;
  }

  writeFileSync(OUT_JSON, JSON.stringify({ patterns }, null, 2) + "\n", "utf8");

  const log = console.log;
  log("== parse-gassmann55 report ==");
  log(`cards: ${actualTotal}（預期 55，未丟卡）`);
  log(
    `per-dimension (actual): ${DIMENSIONS.map((d) => `${d}=${actual[d] ?? 0}`).join(" ")}`,
  );
  log(
    `category headers claim: ${DIMENSIONS.map((d) => `${d}=${claimed[d] ?? 0}`).join(" ")} (total ${claimedTotal})`,
  );
  if (claimedTotal !== actualTotal) {
    log(
      `!! DISCREPANCY: 類別標題宣稱 ${claimedTotal} vs 實際卡片 ${actualTotal}（${DIMENSIONS.map(
        (d) => `${d} ${claimed[d] ?? 0}→${actual[d] ?? 0}`,
      ).join(", ")}）— 以實際卡片為準，全部保留`,
    );
  }
  log(`CVC coverage: ${patterns.length}/${patterns.length} mapped; stages: ${CVC_STAGES.map((s) => `${s}=${stageDist[s] ?? 0}`).join(" ")}`);
  log(`symmetry repairs: ${report.symmetry_repairs.length}`);
  for (const r of report.symmetry_repairs) {
    log(`  - ${r.target}.${r.edge_key} += ${r.pat_id} (repaired from ${r.pat_id} declaration)`);
  }
  log(`unresolved edges (dropped from JSON): ${report.unresolved_edges.length}`);
  for (const u of report.unresolved_edges) {
    log(`  - ${u.pat_id} ${u.edge_type} ➔ ${u.target}`);
  }
  log(`wrote ${OUT_JSON}`);
}

function isDirectRun() {
  if (!process.argv[1]) return false;
  try {
    return (
      realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
    );
  } catch {
    return false;
  }
}

if (isDirectRun()) {
  main();
}

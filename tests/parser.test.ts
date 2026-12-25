import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { describe, expect, it, beforeAll } from "vitest";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const scriptPath = resolve(repoRoot, "scripts", "parse-gassmann55.mjs");
const dataPath = resolve(repoRoot, "src", "data", "gassmann55.json");

const CVC_STAGES = ["Evaluate", "Choose", "Pay", "Use", "Dispose"] as const;
const DIMENSIONS = ["Who", "What", "How", "Why"] as const;

type GassmannPattern = {
  pat_id: string;
  name_zh: string;
  name_en: string;
  dimension: string;
  core_concept: string;
  representative_companies: string[];
  decoupling_stages: string[];
  edges: {
    combines_well_with: string[];
    opposite_to: string[];
    evolved_from: string[];
  };
};

let data: { patterns: GassmannPattern[] };

beforeAll(() => {
  // 產生器須可重入（idempotent）：先跑一次 CLI 產生 JSON，再斷言其內容。
  execFileSync(process.execPath, [scriptPath], { cwd: repoRoot, stdio: "pipe" });
  data = JSON.parse(readFileSync(dataPath, "utf8")) as { patterns: GassmannPattern[] };
});

describe("parse-gassmann55 產生資料", () => {
  it("包含 55 張模式卡", () => {
    expect(data.patterns).toHaveLength(55);
  });

  it("pat_id 唯一且符合 /^PAT_\\d{2}$/", () => {
    const ids = data.patterns.map((p) => p.pat_id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toMatch(/^PAT_\d{2}$/);
    }
  });

  it("dimension 僅限 Who/What/How/Why", () => {
    for (const p of data.patterns) {
      expect(DIMENSIONS).toContain(p.dimension);
    }
  });

  it("core_concept 與 name_zh/name_en 均為非空字串", () => {
    for (const p of data.patterns) {
      expect(p.core_concept.length).toBeGreaterThan(0);
      expect(p.name_zh.length).toBeGreaterThan(0);
      expect(p.name_en.length).toBeGreaterThan(0);
    }
  });

  it("representative_companies 為非空字串陣列且無引註殘留", () => {
    for (const p of data.patterns) {
      expect(p.representative_companies.length).toBeGreaterThan(0);
      for (const c of p.representative_companies) {
        // 引註殘留形如 " 47, 105" 或句號結尾；公司名本身可含數字（如 Car2Go）
        expect(c).not.toMatch(/\d+\s*[,，]\s*\d+/);
        expect(c).not.toMatch(/[。，]\s*$/);
      }
    }
  });

  it("每張卡的 edges 結構齊備且目標 pat_id 均存在於檔案中", () => {
    const ids = new Set(data.patterns.map((p) => p.pat_id));
    for (const p of data.patterns) {
      const edges = p.edges;
      expect(Array.isArray(edges.combines_well_with)).toBe(true);
      expect(Array.isArray(edges.opposite_to)).toBe(true);
      expect(Array.isArray(edges.evolved_from)).toBe(true);
      for (const target of [
        ...edges.combines_well_with,
        ...edges.opposite_to,
        ...edges.evolved_from,
      ]) {
        expect(ids.has(target)).toBe(true);
      }
    }
  });

  it("combines_well_with 與 opposite_to 邊對稱（A 列 B 則 B 必列 A）", () => {
    const byId = new Map(data.patterns.map((p) => [p.pat_id, p]));
    for (const p of data.patterns) {
      for (const target of p.edges.combines_well_with) {
        expect(byId.get(target)?.edges.combines_well_with).toContain(p.pat_id);
      }
      for (const target of p.edges.opposite_to) {
        expect(byId.get(target)?.edges.opposite_to).toContain(p.pat_id);
      }
    }
  });

  it("decoupling_stages 非空、1–2 個值且均在 CVC enum 內", () => {
    for (const p of data.patterns) {
      expect(p.decoupling_stages.length).toBeGreaterThanOrEqual(1);
      expect(p.decoupling_stages.length).toBeLessThanOrEqual(2);
      for (const stage of p.decoupling_stages) {
        expect(CVC_STAGES).toContain(stage);
      }
    }
  });

  it("mandated 錨點：PAT_01 含 Choose 與 Pay；PAT_18 含 Evaluate 與 Pay", () => {
    const byId = new Map(data.patterns.map((p) => [p.pat_id, p]));
    expect(byId.get("PAT_01")?.decoupling_stages).toContain("Choose");
    expect(byId.get("PAT_01")?.decoupling_stages).toContain("Pay");
    expect(byId.get("PAT_18")?.decoupling_stages).toContain("Evaluate");
    expect(byId.get("PAT_18")?.decoupling_stages).toContain("Pay");
  });
});

describe("parse-gassmann55 純函式 parse()", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let parse: (md: string) => { patterns: GassmannPattern[] };

  beforeAll(async () => {
    const mod = await import(scriptPath);
    parse = mod.parse;
  });

  it("導出 parse 且對迷你樣板解析出正確結構（含 \\_ 反跳脫與引註剝離）", () => {
    expect(typeof parse).toBe("function");
    const md = [
      "# 標題",
      "### 【類別一：測試 (What Dimension - 1 Patterns)】",
      "",
      "#### 1\\. PAT\\_01\\_ADD\\_ON (附加模式 / Add-On)",
      "",
      "* **中文名稱**：附加商業模式  ",
      "* **英文名稱**：Add-on  ",
      "* **4D 維度**：What / Why (價值主張拆解) 105, 114  ",
      "* **核心概念**：核心產品低價，附加服務單獨收費 47, 105。  ",
      "* **代表企業**：Ryanair、酷航 47, 105。  ",
      "* **圖譜關係**：COMBINES\\_WELL\\_WITH ➔ PAT\\_31\\_NO\\_FRILLS 47。",
      "",
      "#### 2\\. PAT\\_31\\_NO\\_FRILLS (平價服務 / No Frills)",
      "",
      "* **中文名稱**：平價服務模式  ",
      "* **英文名稱**：No Frills  ",
      "* **4D 維度**：What / How (極致減法) 106  ",
      "* **核心概念**：去掉非必要附加服務，最低價格 106。  ",
      "* **代表企業**：Aldi 106。",
      "",
    ].join("\n");
    const out = parse(md);
    expect(out.patterns).toHaveLength(2);
    const [p01, p31] = out.patterns;
    expect(p01.pat_id).toBe("PAT_01");
    expect(p01.name_zh).toBe("附加商業模式");
    expect(p01.name_en).toBe("Add-on");
    expect(p01.dimension).toBe("What");
    expect(p01.core_concept).toBe("核心產品低價，附加服務單獨收費。");
    expect(p01.representative_companies).toEqual(["Ryanair", "酷航"]);
    // 對稱修補：P31 未列 P01，解析器須自動補上
    expect(p01.edges.combines_well_with).toEqual(["PAT_31"]);
    expect(p31.edges.combines_well_with).toEqual(["PAT_01"]);
    // CVC 映射表須涵蓋 PAT_01（Choose+Pay mandated 錨點）
    expect(p01.decoupling_stages).toContain("Choose");
    expect(p01.decoupling_stages).toContain("Pay");
  });

  it("無法解析為既有 PAT id 的邊目標被捨棄並於 report 中回報", () => {
    const md = [
      "#### 1\\. PAT\\_29\\_MAKE\\_MORE\\_OF\\_IT (大加利用 / Make More of It)",
      "",
      "* **中文名稱**：附加值商業模式  ",
      "* **英文名稱**：Make More of It  ",
      "* **4D 維度**：What / How (資產化) 106  ",
      "* **核心概念**：將內部資產複製為獨立產品銷售 106。  ",
      "* **代表企業**：Amazon AWS 106。  ",
      "* **圖譜關係**：EVOLVED\\_FROM ➔ 內部營運能力外部化 90。",
      "",
    ].join("\n");
    const out = parse(md);
    expect(out.patterns).toHaveLength(1);
    expect(out.patterns[0].edges.evolved_from).toEqual([]);
    expect(out.report.unresolved_edges).toHaveLength(1);
    expect(out.report.unresolved_edges[0].pat_id).toBe("PAT_29");
  });

  it("冪等：同一輸入解析兩次產生相同 JSON", () => {
    const md = readFileSync(
      resolve(repoRoot, "ideas", "MCP 專用 55 種經典商業模式知識庫與知識圖譜 (55 Business Model Knowledge Base & Graph).md"),
      "utf8",
    );
    const a = JSON.stringify(parse(md));
    const b = JSON.stringify(parse(md));
    expect(a).toBe(b);
  });
});
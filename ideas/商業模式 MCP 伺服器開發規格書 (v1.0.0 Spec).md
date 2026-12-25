# 商業模式 MCP 伺服器開發規格書 (Business Model Orchestrator MCP Server Specification v1.0.0)

**文件版本**：v1.0.0**適用 Protocol**：Anthropic Model Context Protocol (MCP) Spec (JSON-RPC 2.0 / stdio & SSE HTTP Transports)**目標開發者**：AI Agent / Software Developer Agent**系統目標**：提供結構化、可驗證、具備狀態追蹤能力之商業模式規劃、重組、壓力測試與假設驗證 MCP 伺服器，使 AI 協同夥伴（Host/Client）能夠精準執行商業模式研討會與創新設計。

## 1\. 系統架構與通訊協定規範 (Architecture & Protocol Specs)

### 1.1 系統角色定位

* **Host / Client**：Claude Desktop / Cursor / Open Manus / 自訂 AI 代理宿主。  
* **MCP Server**：bm-orchestrator-mcp-server (本規格書實作目標)。  
* **通訊機制**：JSON-RPC 2.0 over stdio（預設區域整合）與 Streamable HTTP (SSE)（遠端部署）。

### 1.2 MCP 生命週期握手規範 (Lifecycle Handshake)

1. **initialize Request**：Client 發送 protocolVersion（如 2025-11-25 或 2026-07-28）、capabilities 與 clientInfo。  
2. **initialize Response**：Server 回傳 serverInfo (name: "bm-orchestrator-server", version: "1.0.0") 與 capabilities (tools: { listChanged: true }, prompts: {}, resources: {})。  
3. **notifications/initialized Notification**：Client 必須發送此通知（單向，無 id），完成握手。  
4. **tools/list Request**：Client 取得 Server 暴露的所有工具定義與 JSON Schema。

### 1.3 會話與 Session Handle 狀態管理

本 MCP Server 採 **Stateful Session Engine \+ Explicit Handle** 設計：

* **session\_handle**：UUIDv4 格式不透明字串（例：bmsess\_9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d）。  
* **生存週期 (TTL)**：預設 24 小時。超過 24 小時未操作會回傳 Error 4003 (Session\_Expired)。  
* **資料持久化**：Server 內部維持 InMemory/SQLite 狀態快取，支援多輪對話間動態更新圖板與分析演進。

## 2\. 核心 JSON Schema 資料結構 (Core Data Models)

### 2.1 商業模式圖板 9 格結構 (BusinessModelCanvas)

{  
  "\$schema": "http\://json-schema.org/draft-07/schema\#",  
  "type": "object",  
  "title": "BusinessModelCanvas",  
  "required": \["canvas\_id", "session\_handle", "metadata", "blocks"\],  
  "properties": {  
    "canvas\_id": { "type": "string", "format": "uuid" },  
    "session\_handle": { "type": "string" },  
    "metadata": {  
      "type": "object",  
      "required": \["title", "version", "updated\_at"\],  
      "properties": {  
        "title": { "type": "string" },  
        "industry": { "type": "string" },  
        "version": { "type": "integer", "default": 1 },  
        "updated\_at": { "type": "string", "format": "date-time" }  
      }  
    },  
    "blocks": {  
      "type": "object",  
      "required": \[  
        "customer\_segments", "value\_propositions", "channels",  
        "customer\_relationships", "revenue\_streams", "key\_resources",  
        "key\_activities", "key\_partnerships", "cost\_structure"  
      \],  
      "properties": {  
        "customer\_segments": { "type": "array", "items": { "\$ref": "\#/definitions/CanvasItem" } },  
        "value\_propositions": { "type": "array", "items": { "\$ref": "\#/definitions/CanvasItem" } },  
        "channels": { "type": "array", "items": { "\$ref": "\#/definitions/CanvasItem" } },  
        "customer\_relationships": { "type": "array", "items": { "\$ref": "\#/definitions/CanvasItem" } },  
        "revenue\_streams": { "type": "array", "items": { "\$ref": "\#/definitions/CanvasItem" } },  
        "key\_resources": { "type": "array", "items": { "\$ref": "\#/definitions/CanvasItem" } },  
        "key\_activities": { "type": "array", "items": { "\$ref": "\#/definitions/CanvasItem" } },  
        "key\_partnerships": { "type": "array", "items": { "\$ref": "\#/definitions/CanvasItem" } },  
        "cost\_structure": { "type": "array", "items": { "\$ref": "\#/definitions/CanvasItem" } }  
      }  
    }  
  },  
  "definitions": {  
    "CanvasItem": {  
      "type": "object",  
      "required": \["id", "text"\],  
      "properties": {  
        "id": { "type": "string" },  
        "text": { "type": "string" },  
        "tags": { "type": "array", "items": { "type": "string" } },  
        "link\_to\_block\_id": { "type": "string" }  
      }  
    }  
  }  
}

## 3\. MCP 工具詳細規格 (Tool Specifications)

本 Server 必須完整暴露以下 **10 支 MCP 工具**：

### 工具 1: bm\_canvas\_create

* **功能描述**：建立全新的商業模式圖板會話（Session），初始圖板 9 格。  
* **inputSchema**：  
* {  
*   "type": "object",  
*   "required": \["title", "industry"\],  
*   "properties": {  
*     "title": { "type": "string", "description": "專案或企業名稱" },  
*     "industry": { "type": "string", "description": "所屬產業或領域" },  
*     "initial\_value\_proposition": { "type": "string", "description": "初步價值主張敘述" }  
*   }  
* }  
* **傳回結果範例 (structuredContent)**：  
* {  
*   "session\_handle": "bmsess\_9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",  
*   "canvas\_id": "c71a39b2-1081-4f07-8e12-32a76f2bfa01",  
*   "status": "CREATED",  
*   "message": "已成功建立商業模式圖板會話。"  
* }

### 工具 2: bm\_canvas\_update\_block

* **功能描述**：針對指定會話中的圖板 9 格進行新增、修改或刪除卡片。  
* **inputSchema**：  
* {  
*   "type": "object",  
*   "required": \["session\_handle", "block\_name", "action", "items"\],  
*   "properties": {  
*     "session\_handle": { "type": "string" },  
*     "block\_name": {  
*       "type": "string",  
*       "enum": \[  
*         "customer\_segments", "value\_propositions", "channels",  
*         "customer\_relationships", "revenue\_streams", "key\_resources",  
*         "key\_activities", "key\_partnerships", "cost\_structure"  
*       \]  
*     },  
*     "action": { "type": "string", "enum": \["ADD", "REPLACE\_ALL", "REMOVE"\] },  
*     "items": {  
*       "type": "array",  
*       "items": {  
*         "type": "object",  
*         "required": \["text"\],  
*         "properties": {  
*           "id": { "type": "string" },  
*           "text": { "type": "string" },  
*           "tags": { "type": "array", "items": { "type": "string" } }  
*         }  
*       }  
*     }  
*   }  
* }

### 工具 3: bm\_pattern\_search

* **功能描述**：檢索與比對經典商業模式資料庫（包含 55 模式導航、脫鉤理論、獲利世代模式庫、新經濟 50 模式）。  
* **inputSchema**：  
* {  
*   "type": "object",  
*   "properties": {  
*     "query": { "type": "string", "description": "關鍵字搜尋 (如: 訂閱、剃刀與刀片, 免費)" },  
*     "category": { "type": "string", "enum": \["Revenue", "Platform", "Operation", "Strategy", "ALL"\] },  
*     "decoupling\_stage": { "type": "string", "enum": \["Evaluate", "Choose", "Pay", "Use", "Dispose"\] }  
*   }  
* }

### 工具 4: bm\_pattern\_recombine (重组引擎)

* **功能描述**：套用 Gassmann 90% 重組法則，強迫將 2\~3 種商業模式進行交叉重組，激發突破性方案。  
* **inputSchema**：  
* {  
*   "type": "object",  
*   "required": \["session\_handle", "base\_pattern\_ids"\],  
*   "properties": {  
*     "session\_handle": { "type": "string" },  
*     "base\_pattern\_ids": {  
*       "type": "array",  
*       "items": { "type": "string" },  
*       "minItems": 2,  
*       "maxItems": 3,  
*       "description": "欲重組的模式代碼 (例如: \['PAT\_FREEMIUM', 'PAT\_RAZOR\_BLADE'\])"  
*     },  
*     "innovation\_goal": { "type": "string", "description": "重組創新目標" }  
*   }  
* }

### 工具 5: bm\_decoupling\_analysis (脫鉤分析)

* **功能描述**：依據 Thales Teixeira 脫鉤理論，拆解顧客價值鏈 (CVC)，找出對手破口與防禦策略。  
* **inputSchema**：  
* {  
*   "type": "object",  
*   "required": \["session\_handle", "industry\_cvc\_steps"\],  
*   "properties": {  
*     "session\_handle": { "type": "string" },  
*     "industry\_cvc\_steps": {  
*       "type": "array",  
*       "items": {  
*         "type": "object",  
*         "required": \["stage", "activity\_name", "cost\_type"\],  
*         "properties": {  
*           "stage": { "type": "string", "enum": \["Evaluate", "Choose", "Pay", "Use", "Dispose"\] },  
*           "activity\_name": { "type": "string" },  
*           "cost\_type": { "type": "string", "enum": \["Financial", "Time", "Effort"\] }  
*         }  
*       }  
*     }  
*   }  
* }

### 工具 6: bm\_epicenter\_ideation (震央發想)

* **功能描述**：從四大大震央（資源驅動、價值主張驅動、顧客驅動、財務驅動）進行思考發想與變異原型。  
* **inputSchema**：  
* {  
*   "type": "object",  
*   "required": \["session\_handle", "epicenter"\],  
*   "properties": {  
*     "session\_handle": { "type": "string" },  
*     "epicenter": {  
*       "type": "string",  
*       "enum": \["Resource-driven", "Offer-driven", "Customer-driven", "Finance-driven"\]  
*     },  
*     "constraints": { "type": "array", "items": { "type": "string" } }  
*   }  
* }

### 工具 7: bm\_scenario\_stress\_test (壓力測試)

* **功能描述**：針對目前圖板注入外部極端市場變異（What-if 壓力測試），評估受受打擊程度與脆弱度。  
* **inputSchema**：  
* {  
*   "type": "object",  
*   "required": \["session\_handle", "scenario\_type"\],  
*   "properties": {  
*     "session\_handle": { "type": "string" },  
*     "scenario\_type": {  
*       "type": "string",  
*       "enum": \["Competitor\_Price\_War", "Supply\_Chain\_Disruption", "Customer\_Churn\_Spike", "Regulatory\_Ban", "Free\_Substitute"\]  
*     },  
*     "severity": { "type": "integer", "minimum": 1, "maximum": 5 }  
*   }  
* }

### 工具 8: bm\_financial\_simulator (財務與單位經濟學試算)

* **功能描述**：評估 Unit Economics (CAC, LTV, Retention, Break-even)，計算 ARR/MRR 經常性收益模型。  
* **inputSchema**：  
* {  
*   "type": "object",  
*   "required": \["session\_handle", "pricing\_model"\],  
*   "properties": {  
*     "session\_handle": { "type": "string" },  
*     "pricing\_model": { "type": "string", "enum": \["Subscription", "Pay-per-use", "Transaction-fee", "Freemium"\] },  
*     "estimated\_cac": { "type": "number" },  
*     "estimated\_arpu": { "type": "number" },  
*     "monthly\_churn\_rate": { "type": "number" },  
*     "fixed\_costs\_monthly": { "type": "number" }  
*   }  
* }

### 工具 9: bm\_hypothesis\_matrix (未驗證假設與 MVP 矩陣)

* **功能描述**：提煉圖板中的最關鍵脆弱假設 (Riskiest Assumptions)，並排序產出 MVP 驗證實驗藍圖。  
* **inputSchema**：  
* {  
*   "type": "object",  
*   "required": \["session\_handle"\],  
*   "properties": {  
*     "session\_handle": { "type": "string" }  
*   }  
* }

### 工具 10: bm\_storyboard\_narrative (故事化與簡報生成)

* **功能描述**：將結構化圖板自動轉化為顧客旅程故事 (Customer Journey Story) 或投資人 Pitch 腳本。  
* **inputSchema**：  
* {  
*   "type": "object",  
*   "required": \["session\_handle", "perspective"\],  
*   "properties": {  
*     "session\_handle": { "type": "string" },  
*     "perspective": { "type": "string", "enum": \["Customer\_Journey", "Investor\_Pitch", "Internal\_Alignment"\] }  
*   }  
* }

## 4\. MCP Prompts 預設工作流規範 (Pre-configured Prompts)

Server 需在 prompts/list 暴露以下 3 個標準 Prompts：

* **bm\_workshop\_facilitator**：  
* 引導 AI 擔任蘇格拉底式研討會主持人，按「描繪現狀 ➔ 震央發想 ➔ 壓力測試 ➔ 故事驗證」四階段帶領使用者。  
* **bm\_disruption\_audit**：  
* 審視特定傳統產業，自動搜尋可能的解耦破口（Decoupling Breach）。  
* **bm\_pivot\_strategy**：  
* 當現有商業模式失效時，引導團隊選擇 Pivot 轉型路線。

## 5\. 錯誤碼定義 (Error Handling Specifications)

遵守 JSON-RPC 2.0 錯誤碼規範，並擴充商業邏輯自訂錯誤碼：  
錯誤碼 (Code),名稱 (Message),觸發原因說明  
\-32600,Invalid Request,請求物件不符合 JSON-RPC 2.0 格式規範  
\-32601,Method Not Found,呼叫未知的工具或方法  
\-32602,Invalid Params,輸入參數未通過 JSON Schema 校驗 (如漏填必填欄位)  
\-32603,Internal Error,MCP Server 內部執行錯誤  
4001,Canvas\_Logic\_Conflict,圖板內部邏輯衝突（例：無對應通路卻預期高價值主張）  
4002,Pattern\_NotFound,請求的商業模式代碼不存在於資料庫中  
4003,Session\_Expired,session\_handle 無效或已超過 24 小時 TTL

## 6\. 開發者 Agent 實作藍圖 (Developer Implementation Roadmap)

### 6.1 建議技術棧

* **語言**：TypeScript (Node.js 18+)  
* **官方 SDK**：@modelcontextprotocol/sdk  
* **資料驗證**：zod 或 ajv  
* **單元測試**：jest / vitest

### 6.2 專案檔案結構

bm-orchestrator-mcp-server/  
├── src/  
│   ├── server.ts              \# MCP Server 入口與 JSON-RPC 通訊管道  
│   ├── handlers/  
│   │   ├── tools.ts           \# 10 支 Tool handler 實作 logic  
│   │   ├── prompts.ts         \# Prompts 列表與處理 logic  
│   │   └── resources.ts       \# Resources 提供與模板讀取  
│   ├── engine/  
│   │   ├── canvas\_manager.ts  \# 圖板 Session 狀態管理與 9 格運算  
│   │   ├── pattern\_db.ts      \# 55 模式與解耦模式資料庫  
│   │   ├── simulator.ts       \# 財務試算與壓力測試模擬器  
│   │   └── hypothesis.ts     \# 假設風險提煉引擎  
│   └── schema/  
│       └── bm\_schemas.ts      \# Zod / JSON Schema 定義  
├── package.json  
└── tsconfig.json  
*規格書完畢，可直接提供給任何 Developer Agent 依據規格建立專案並執行實作。*  

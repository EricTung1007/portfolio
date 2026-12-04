---
title: "Qwen4 特刊｜北冥有魚：當前代旗艦的能力開始進入個人電腦"
date: "2026-12-04"
category: "Minerva's Den"
tags: ["Qwen4", "Local AI", "MoE", "Engram", "Agentic RAG", "Benchmarks"]
stamp: "FIELD NOTES"
sources:
  - "https://huggingface.co/Qwen/Qwen4-35B-A3B"
  - "https://huggingface.co/blog/qwen4"
  - "https://unsloth.ai/docs/models/qwen4"
  - "https://artificialanalysis.ai/models/qwen4-35b-a3b"
  - "https://artificialanalysis.ai/models/creators/alibaba"
  - "https://artificialanalysis.ai/evaluations/aa-briefcase"
  - "https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5"
  - "https://deepswe.datacurve.ai/"
  - "https://snorkel.ai/leaderboard/terminal-bench/"
  - "https://benchlm.ai/benchmarks/apex-agents"
  - "https://benchlm.ai/benchmarks/healthbenchprofessional"
  - "https://deepseek.com/en/news/v4-preview/"
  - "https://cellcog.ai/blog/qwen4-35b-a3b/"
  - "https://asiatimes.com/2026/11/what-alibaba-left-blank-about-qwen4/"
  - "https://omlx.ai/"
  - "https://www.reddit.com/r/oMLX/comments/1ych66e/omlx_085_qwen4_supporttransformers_engine_for/"
---

2026 年 11 月 6 日，Qwen 發布了一張沒有模型名稱、參數或測試成績的[預告海報](https://asiatimes.com/2026/11/what-alibaba-left-blank-about-qwen4/)。海面上方，數以千計的飛鳥聚集成一條巨魚。海報引用《莊子·逍遙遊》的第一句，卻刻意留下最後一個字的空白：「北冥有魚，其名為 _」。

四週後，2026 年 12 月 4 日，Qwen4-35B-A3B 正式進入開放權重模型的行列。對我正在建構的 Minerva’s Den 而言，這次發布的意義非常具體：如果一部只有 32GB 統一記憶體的 Mac mini 能執行具備前代雲端旗艦部分能力的模型，那麼個人 AI 系統的設計空間將發生變化。但要理解這個變化，必須同時看模型的能力、實際運算成本，以及仍未解決的可靠性問題。

## 01 / 35B 並不是全部：Qwen4 的架構

[Qwen 官方模型卡](https://huggingface.co/Qwen/Qwen4-35B-A3B)與 [Hugging Face 發布文章](https://huggingface.co/blog/qwen4)描述的是一個原生多模態的混合專家模型（Mixture of Experts，MoE），支援文字、圖片及影片，原生上下文長度為 1,048,576 tokens。模型卡將主模型列為 35B 參數、3B 啟用參數；Hugging Face 的較細計量約為 3.8B 啟用參數。兩種數字採用的計量精度與口徑未必一致，不應混用作精確運算量估計。除此之外，模型另有約 20B 的 N-gram 記憶表，以及約 2B 的多 Token 預測模組（MTP）。完整權重規模約為 56 至 57B，視計量口徑而定。

| 組件 | 規模／配置 | 作用 |
| --- | --- | --- |
| 主模型 | 35B | 語言與多模態推理 |
| 每 Token 啟用權重 | 約 3 至 3.8B | 降低每步 MoE 計算與權重讀取 |
| 專家配置 | 256 個路由專家，8 個路由專家及 1 個共享專家啟用 | 根據 Token 表示分配運算 |
| 混合注意力 | 40 層，10 組；每組 3 層 Gated DeltaNet、1 層稀疏注意力 | 平衡序列處理成本及全域資訊存取 |
| N-gram embedding／Engram | 約 20B | 查找局部 Token 序列的學習表示 |
| MTP | 約 2B | 預測多個後續 Token，支援推測解碼 |
| 原生上下文 | 1,048,576 tokens | 提供較大的單次工作空間 |

架構上的第一個改變是將總參數與每 Token 所需的運算分開。Dense 模型的前饋層對每個 Token 使用相同的權重；MoE 則由路由器選擇專家。27B Dense 與 35B MoE 因此不能單靠名稱比較速度。在小批次解碼中，權重搬移往往是瓶頸；減少需要讀取的專家權重，有機會提升速度。但路由、注意力、共享層、記憶表和推測解碼仍有額外成本。啟用參數降低約九成，並不等於延遲降低九成。

第二個改變是混合注意力。Gated DeltaNet 以遞迴更新的狀態處理序列，不需要在每一層保留全部歷史 Token 的完整注意力快取；稀疏注意力層則提供對較長距離資訊的選擇性存取。這種配置有利於長上下文，但不能保證模型在一百萬 Token 中找出所有關鍵資訊。上下文容量、檢索準確率、首 Token 延遲及長序列解碼成本是不同指標。

第三個改變是 Engram。N-gram 指連續數個 Token 的組合。模型可透過對局部序列進行映射，取得預先學習的嵌入向量，再將其加入運算。大型查找表只需要讀取當前所需的部分資料，因此可以採用 SSD 映射或卸載等方式降低常駐記憶體。這與把整個專家層反覆搬入 GPU 的存取模式不同。它也不同於 RAG：Engram 儲存訓練期間學習的表示，RAG 則從外部文件取得可更新、可引用的資料。Engram 不會自動記住昨天的新聞，也不能代替文獻搜尋。

第四個改變是 MTP。推測解碼先產生候選 Token，再由主模型驗證；候選越符合主模型，越有機會在一次驗證中接受多個 Token。實際效益取決於接受率、草稿成本、驗證批次以及引擎實作。程式碼、自然語言及工具輸出可能呈現不同的接受率，因此不能以單一 tokens/s 數字描述所有任務。

這些技術的共同方向，是將原本集中於大量模型權重與注意力運算的成本，重新分配到專家選擇、序列狀態、記憶查找和多 Token 驗證。Qwen3.8-Flash-Next 已預覽部分設計；Qwen4 將其帶入更小的部署規模。

## 02 / 全部十二項發布測試：代際提升在哪裡？

以下收錄 Qwen4 模型發布資料中的全部十二項測試。綠色方塊表示 Qwen4 的分數高於該欄模型，紅色表示較低，黃色表示相同；N/A 表示沒有足夠的對應數據。顏色始終以 Qwen4 為基準，不表示統計顯著性。除 AA-Briefcase 為 Elo 評級外，數值為百分制分數。資料來源為[模型卡](https://huggingface.co/Qwen/Qwen4-35B-A3B)、[Unsloth](https://unsloth.ai/docs/models/qwen4)及[完整發布數據轉錄](https://cellcog.ai/blog/qwen4-35b-a3b/)。

| Benchmark | Qwen4 35B | Qwen3.8 27B | Inkling 2 Mini | Flash-Next |
| --- | ---: | ---: | ---: | ---: |
| DeepSWE v1.1 | **61.8** | 🟩 42.2 | 🟩 48.2 | 🟩 58.7 |
| Terminal-Bench 4.1 | **21.2** | 🟩 5.6 | 🟩 5.6 | 🟥 24.2 |
| FrontierCode-AA 2.0 | **16.1** | 🟩 14.9 | 🟩 15.1 | 🟥 27.1 |
| NL2Repo | **51.7** | 🟩 42.3 | 🟩 41.8 | 🟩 48.1 |
| Work360 | **42.9** | 🟩 37.1 | 🟩 30.4 | 🟥 43.7 |
| APEX Agents v1.1 | **59.0** | 🟩 47.5 | 🟩 50.9 | 🟥 61.0 |
| AA-Briefcase v1.1 (Elo) | **1486** | 🟩 1391 | 🟩 1263 | 🟥 1567 |
| AutomationBench-AA | **57.9** | 🟩 48.2 | 🟩 41.8 | 🟩 55.9 |
| HealthBench Professional | **47.4** | 🟩 29.8 | 🟩 45.7 | 🟩 34.8 |
| GPQA | **86.9** | 🟥 89.2 | 🟨 86.9 | 🟥 91.7 |
| Chartography | **27.8** | 🟨 27.8 | 🟩 22.1 | 🟩 24.6 |
| VideoIndex | **52.9** | 🟩 51.9 | 🟩 44.0 | 🟩 51.4 |

Qwen4 對 Qwen3.8-27B 為 10 勝、1 平、1 負；對 Inkling 2 Mini 為 11 勝、1 平；對約 125B 主模型的 Qwen3.8-Flash-Next 則為 6 勝、6 負。這比只展示模型最高分的圖表更有意義，因為它顯示能力提升並不均勻。

DeepSWE v1.1 測量長時間軟體工程任務，Qwen4 從 42.2 提升至 61.8，增加 19.6 個百分點，相對增幅約 46.4%。如果任務包含多個檔案、測試失敗和反覆修正，這比單純的程式碼補全能力更接近真實使用情境。NL2Repo 增加 9.4 個百分點，表示從需求建立程式庫的能力也改善，但 FrontierCode-AA 2.0 只提高 1.2 個百分點，且仍落後 Flash-Next 11.0 個百分點。這說明不同類型的程式工程能力不能互相替代。

Terminal-Bench 4.1 由 5.6 提高至 21.2，增加 15.6 個百分點，分數約為原來的 3.79 倍。然而 21.2 仍是一個相對低的絕對分數。在嚴格判定成功或失敗的終端機環境中，模型可能能完成部分步驟，卻無法完成整個任務。對長時間自主 Agent 而言，這個限制比相對增幅更重要。

AutomationBench-AA 增加 9.7 個百分點，APEX Agents v1.1 增加 11.5 個百分點，AA-Briefcase 增加 95 Elo。這三組數據指向工作流程、自動化及知識工作能力的改善。Elo 是相對評級，不能將 95 Elo 解讀為 6.8% 的任務成功率提升。Work360 則是 Qwen 自建測試，應與有獨立公開排行榜的項目分開判讀。

一般知識與感知能力的變化相對小。GPQA 從 89.2 降至 86.9，Chartography 維持 27.8，VideoIndex 只增加 1.0 個百分點。HealthBench Professional 從 29.8 增至 47.4，但該分數不能代表醫療應用已達可安全獨立使用的程度。Qwen4 最明確的代際進步集中在多步驟工作，而非所有知識與推理領域。

## 03 / 與美國閉源模型的能力交集

要判斷本地 AI 已經接近哪一代閉源模型，不能只找一個落後於 Qwen4 的分數。以下將前次研究蒐集的跨榜單分數放回原本的十二項測試矩陣。由於不同公開排行榜的快照、推理預算、執行框架及評分器可能不同，此表為已公開成績的比較性整理，並非同一實驗的重跑結果；N/A 不等於零分。閉源數字中尚未取得原始完整配置的項目屬暫定參照。

| Benchmark | Qwen4 35B | Opus 4.8 | GPT-5.5 | Gemini 3.7 Flash | Grok 4.5 | Muse Spark 1.2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| DeepSWE v1.1 | **61.8** | 🟩 59.0 | 🟥 67.0 | 🟥 65.5 | 🟩 54.0 | 🟩 55.0 |
| Terminal-Bench 4.1 | **21.2** | 🟥 21.7 | 🟩 16.2 | 🟩 12.6 | 🟩 10.6 | 🟩 6.1 |
| FrontierCode-AA 2.0 | **16.1** | N/A | N/A | N/A | N/A | N/A |
| NL2Repo | **51.7** | 🟥 69.7 | N/A | N/A | N/A | N/A |
| Work360 | **42.9** | N/A | N/A | N/A | N/A | N/A |
| APEX Agents v1.1 | **59.0** | 🟩 48.9 | 🟩 55.1 | 🟥 67.8 | N/A | N/A |
| AA-Briefcase v1.1 (Elo) | **1486** | 🟩 1321 | 🟩 1135 | 🟩 1115 | 🟩 1277 | 🟩 1322 |
| AutomationBench-AA | **57.9** | 🟩 45.6 | 🟩 47.3 | 🟥 62.0 | 🟨 57.9 | 🟩 40.6 |
| HealthBench Professional | **47.4** | 🟥 55.8 | 🟥 51.8 | N/A | N/A | N/A |
| GPQA | **86.9** | 🟥 92.0 | N/A | 🟥 94.5 | N/A | 🟥 90.4 |
| Chartography | **27.8** | N/A | N/A | N/A | N/A | N/A |
| VideoIndex | **52.9** | N/A | N/A | N/A | N/A | N/A |

最直接的證據來自 [DeepSWE 官方排行榜](https://deepswe.datacurve.ai/)。可讀取的 2026 年 8 月 7 日快照將 Claude Opus 4.8 列為約 59%（誤差 ±2%），GPT-5.5 約 67%（±6%）、Grok 4.5 約 54%、Muse Spark 1.2 約 55%、GPT-5.4 約 52%、Gemini 3.6 Flash 約 49%。因此，Qwen4 發布分數 61.8 在這個項目上高於 Opus 4.8 約 2.8 個百分點，也高於 GPT-5.4 約 9.8 個百分點；與 GPT-5.5 仍有約 5.2 個百分點差距。較新的資料快照也將 Gemini 3.7 Flash 列在約 65.5。這些是分數位置，不是統計顯著優勢，尤其不同測試條件會影響小幅差距。

Opus 4.8 是合理的前代旗艦參照，因為它在 DeepSWE 和部分終端機測試的位置與 Qwen4 接近。然而 Qwen4 在 NL2Repo 的 51.7 仍低於先前蒐集的 Opus 4.8 參照 69.7。從修復既有系統到設計完整新系統，模型能力並非一條直線。閉源模型的參數通常未公開，所以本文比較的是已公布的任務能力，而非猜測它們的參數規模。

## 04 / 現役旗艦仍然領先

| Benchmark | Qwen4 35B | Opus 5.5 | GPT-6.2 Astra | Gemini 4 Neon | Qwen4 Max |
| --- | ---: | ---: | ---: | ---: | ---: |
| DeepSWE v1.1 | **61.8** | 🟥 74.2 | N/A | N/A | 🟥 75.7 |
| Terminal-Bench 4.1 | **21.2** | 🟥 59.6 | 🟥 66.2 | 🟥 65.2 | 🟥 47.5 |
| FrontierCode-AA 2.0 | **16.1** | 🟥 46.4 | 🟥 49.0 | 🟥 44.4 | 🟥 26.5 |
| NL2Repo | **51.7** | N/A | N/A | N/A | N/A |
| Work360 | **42.9** | N/A | N/A | N/A | 🟥 52.7 |
| APEX Agents v1.1 | **59.0** | 🟥 73.5 | 🟥 72.2 | 🟥 82.9 | 🟥 72.1 |
| AA-Briefcase v1.1 (Elo) | **1486** | 🟥 1822 | 🟥 1642 | 🟥 1698 | 🟥 1686 |
| AutomationBench-AA | **57.9** | 🟥 69.5 | 🟥 77.2 | 🟥 79.3 | 🟥 72.5 |
| HealthBench Professional | **47.4** | 🟥 59.9 | 🟥 66.7 | 🟥 63.6 | 🟥 60.0 |
| GPQA | **86.9** | 🟥 94.1 | 🟥 96.8 | 🟥 96.3 | N/A |
| Chartography | **27.8** | 🟥 66.3 | N/A | N/A | 🟥 54.2 |
| VideoIndex | **52.9** | 🟥 74.8 | N/A | N/A | 🟥 68.1 |

資料來自先前整理的 Artificial Analysis、Mercor、DeepSWE 及其他公開榜單快照，並非一致配置的實驗；尤其 [Snorkel 的 Terminal-Bench 排行榜](https://snorkel.ai/leaderboard/terminal-bench/)另列不同 Agent harness 下的成績，例如 Opus 5.5 搭配 Claude Code 可達 65.8，而其他評估條件下可能只有 59.6。不能任意選取不同設定的最高分再宣稱公平對決。表內 HealthBench 數據亦可能使用不同評分器。Qwen4-35B 的發布分數是 47.4；60.0 屬於 Qwen4-Max，兩者不可混淆。

在 FrontierCode、Terminal-Bench 等高難度任務上，Qwen4 與現役旗艦仍有巨大差距。相較 GPT-6.2 Astra，前次整理的 FrontierCode 分數為 16.1 對 49.0，Terminal-Bench 為 21.2 對 66.2；APEX 則為 59.0 對 72.2。這顯示本地模型接近前代旗艦的特定工作能力，並未全面追上現役前沿模型。

獨立評測也提供重要的反例。[Artificial Analysis 的 Intelligence Index v5.0.2](https://artificialanalysis.ai/models/qwen4-35b-a3b)在發布當天給 Qwen4 約 25 分。同版本資料將 Qwen3.8-27B 列為約 20、Flash-Next 28、Qwen4-Max 43。該指數涵蓋九項評估，包括困難的科學推理、文件理解、終端機和程式工程。綜合指數仍落後較大的 Flash-Next，與發布表格六勝六負的結果一致，並不支持「35B 已全面取代大型模型」的說法。不同版本指數不可直接相減。

## 05 / 模型規模的真正變化

| 模型 | 主模型參數 | 啟用參數 | DeepSWE v1.1 |
| --- | ---: | ---: | ---: |
| Qwen4-35B-A3B | 35B | 約 3 至 3.8B | **61.8** |
| Qwen3.8-Flash-Next | 125B | 約 6B | 🟩 58.7 |
| DeepSeek V4 Flash | 284B | 13B | 🟩 約 53 |
| DeepSeek V4 Pro | 1,600B | 49B | 🟥 約 63 |

[DeepSeek 官方架構資料](https://deepseek.com/en/news/v4-preview/)確認 V4 Flash 與 Pro 的規模。DeepSWE 的 Flash 分數取自 Datacurve 可讀取快照，Pro 約 63 為先前公開榜單參照，未在相同快照重新取得；因此只能判斷分數相近，不能宣稱統計上的勝負。Qwen4 另外具有記憶表及 MTP，完整權重約 56 至 57B；Flash-Next 也具備額外記憶模組。上表的主模型參數不等同於總下載大小或 RAM 需求。

以主模型規模計算，DeepSeek V4 Flash 約為 Qwen4 的 8.1 倍；若將 Qwen4 額外權重計入，比例約為 5 倍。Qwen4 在 DeepSWE 上仍高出約 8.8 個百分點。更大的 V4 Pro 在該測試仍略高。這是參數效率的具體例子，但訓練資料、訓練算力、推理 Token 預算與 harness 同時影響結果，不能將所有提升歸因於 MoE 或 Engram。

## 06 / 18GB 能執行，與 18GB 能完成工作，是兩件事

Unsloth 的[部署指南](https://unsloth.ai/docs/models/qwen4)與發布圖顯示，將 Engram 放在 SSD 的前提下，GGUF 量化版本的記憶體需求約如下：

| 量化 | 估計記憶體 | 32GB 名義剩餘 |
| --- | ---: | ---: |
| UD-IQ1_S | 9.3GB | 22.7GB |
| UD-IQ2_XS | 12.5GB | 19.5GB |
| UD-IQ3_XXS | 16.7GB | 15.3GB |
| UD-IQ4_XS | 19.9GB | 12.1GB |
| UD-Q4_K_XL | 24.1GB | 7.9GB |
| UD-Q8_K_XL | 38.8GB | 不足 |

這些不是完整的 Mac 系統峰值實測，亦不包含所有應用、快取、工具程序的成本。3-bit 方案另需約 20GB SSD 空間存放 Engram；不同量化版本及引擎的實際檔案大小可能不同。Unsloth 的發布圖以原始 BF16 模型的 top-1 Token 一致率衡量部分量化品質，但一致率並不等同於 Agent 任務成功率：少量工具名稱、JSON 參數或程式語法的錯誤，就可能使一整段工作失敗。

在 Mac mini M4 的 32GB 統一記憶體上，作業系統、模型、KV Cache（注意力使用的歷史鍵值資料）、搜尋工具、Python 及瀏覽器都會競爭相同的記憶體。24.1GB 模型需求所剩的 7.9GB 是名義上限，而非全部可提供給上下文的容量。一百萬 Token 的原生窗口也不代表能在此硬體上無成本使用一百萬 Token。預填充時間、稀疏注意力工作區及 SSD 隨機讀取延遲仍需實測。

好消息是 [Hugging Face 發布文章](https://huggingface.co/blog/qwen4)已確認 Apple Silicon 的 oMLX 與 mlx-lm 執行路徑；[oMLX 0.8.5 發布消息](https://www.reddit.com/r/oMLX/comments/1ych66e/omlx_085_qwen4_supporttransformers_engine_for/)亦明確宣布 Qwen4 支援。這修正了發布初期仍不確定相容性的判斷。TurboQuant 可壓縮相容注意力層的 KV Cache，與模型權重量化不同；它在新架構的完整相容性、MTP 接受率及 Engram 卸載的最佳設定，仍須以實際版本和模型權重測試。

## 07 / Minerva’s Den：從模型排行榜回到系統工程

我的目標並不是在 Mac mini 上得到一個只會回答問題的模型，而是建立能搜尋網路、改寫查詢、交叉驗證來源、執行程式以及製作檔案和圖表的本地研究系統。這類 Agentic RAG 的瓶頸，是模型能否在多輪工具操作中維持正確的任務狀態，發現資料不足後重新檢索，並在有充分證據時停止。

Qwen4 的 DeepSWE、AutomationBench、APEX 和 Briefcase 成績，使它成為值得測試的主模型。但原始十二項表格沒有 BrowseComp 搜尋測試，也沒有證明在一百萬 Token 下的檢索準確率。此前 Inkling 2 Mini 在使用上下文壓縮的公開 BrowseComp 評估中報告 79%，Qwen3.8-27B 為 61.6%；這項結果需要注意不同測試設定，但足以說明在沒有 Qwen4 對應數據之前，不能宣告搜尋型 Agent 的優劣已定。

我會將三款模型放進同一個 harness，固定工具、搜尋來源、上下文上限及停止條件。先比較原始能力，再比較可在 32GB 上部署的量化版本。任務包括跨來源事實查核、重新查詢、文件產出、圖表資料驗證，以及工具失敗後的恢復。模型要產生可開啟的檔案，且引用必須支持對應主張。不能只以回答看起來合理或文字較長作為成功標準。

| 評估維度 | 應記錄的量 |
| --- | --- |
| 正確性 | 端到端成功率、引用正確率、未支持的主張 |
| 搜尋與恢復 | 重新查詢成功率、工具錯誤恢復率、停止時的證據覆蓋 |
| 推理效率 | TTFT、prefill tok/s、decode tok/s、每任務 Token 數與總耗時 |
| 資源成本 | 記憶體峰值、swap、SSD 讀取、耗電與任務併發能力 |
| 產物品質 | 檔案可讀性、數據一致性、圖表與原始資料吻合程度 |

TTFT 是首 Token 延遲；prefill 是處理輸入上下文，decode 是生成輸出。這兩段的效能可能完全不同。真正有意義的效率指標是每個成功任務的總時間與資源成本，而非單次短提示的最高生成速度。低成本本地 Token 讓重複搜尋、離線實驗、測試與修正變得更容易，但用電、SSD、硬體折舊及人工驗證仍然有成本。

## 08 / 資料界線與結論

本期資料截止 2026 年 12 月 4 日。發布表的十二項分數已完整列出；跨榜單矩陣整合此前研究的公開快照，部分精確閉源數字尚不能重新取得同一配置，故標為參照而非獨立重現。缺失值保留 N/A。本文沒有在 M4 上重跑 Qwen4，也沒有將發布成績視為 4-bit 量化後的結果。來源包括 Qwen 模型卡、Hugging Face、Unsloth、Datacurve、Artificial Analysis、Mercor 相關榜單及 DeepSeek 官方資料，連結列於相應段落及文章來源欄。

我對這次發布最感興趣的地方，是可使用的智慧與可承擔的資源需求之間的關係正在改變。以前必須交給雲端的部分工作，現在開始有機會在自己的機器上進行。模型可以被替換、量化、檢查及重新組合；資料不必因每次推理而離開本地環境；工作流程可以反覆實驗，而不必為每一個輸出 Token 付費。這並不表示閉源旗艦失去價值。高難度程式工程、複雜終端機操作與長時間自主規劃，仍是目前最大的差距。

但對個人 AI 而言，最有價值的進展不一定是追上世界第一。只要模型能力跨越某類工作可實際使用的門檻，新的系統就有機會成立。Qwen4-35B 讓我看見 Minerva’s Den 的下一個可測試方向：將較可靠的 Agent 能力、長上下文以及低邊際成本結合在同一部個人電腦上，再透過工程設計補足模型尚未具備的能力。

回到十一月的那張海報。莊子筆下的鯤最後化而為鵬，但故事的第一句，只是為那條魚命名。我們現在所看到的，或許正是這個階段：變化已經開始，真正的能力仍有待我們用工程實驗證明。

The becoming begins.

北冥有魚，其名為鯤。

---
title: "Qwen4 Special Issue | The Becoming Begins: Former Frontier Capabilities on a Personal Computer"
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

On November 6, 2026, Qwen published a [teaser](https://asiatimes.com/2026/11/what-alibaba-left-blank-about-qwen4/) without a model name, parameter count or benchmark. Thousands of birds formed the outline of a giant fish above the sea. The caption borrowed the opening of Zhuangzi's *Free and Easy Wandering*, leaving the final character of the fish's name blank.

Four weeks later, on December 4, Qwen4-35B-A3B arrived as an open-weight model. Its significance for Minerva's Den is unusually concrete: if a 32 GB Mac mini can run a model with some capabilities of former cloud flagships, the design space of personal AI systems changes. Understanding that change requires looking at performance, actual inference costs and the reliability problems that remain unresolved.

## 01 / 35B is not the whole model

The [official model card](https://huggingface.co/Qwen/Qwen4-35B-A3B) and [Hugging Face launch article](https://huggingface.co/blog/qwen4) describe a natively multimodal mixture-of-experts (MoE) model supporting text, images and video, with a native context of 1,048,576 tokens. The card describes 35B main parameters and 3B active parameters; the Hugging Face article gives a more granular estimate of roughly 3.8B active. These figures should not be treated as interchangeable precision estimates. There are also approximately 20B N-gram memory parameters and a 2B multi-token prediction module (MTP). Counting these components yields approximately 56–57B weights depending on accounting.

| Component | Size or configuration | Function |
| --- | --- | --- |
| Main model | 35B | Language and multimodal reasoning |
| Active weights per token | Approximately 3–3.8B | Sparse expert computation |
| Experts | 256 routed experts; 8 routed plus 1 shared active | Allocate computation by token |
| Hybrid attention | 40 layers in 10 blocks; 3 Gated DeltaNet and 1 sparse attention layer per block | Balance sequence cost and access to earlier information |
| N-gram embedding / Engram | About 20B | Retrieve learned representations of local token sequences |
| MTP | About 2B | Predict multiple subsequent tokens for speculative decoding |
| Native context | 1,048,576 tokens | Provide a larger working context |

The first architectural distinction is between total parameters and computation per token. A dense feed-forward layer uses the same weights for each token; MoE routing selects experts. The names 27B dense and 35B MoE therefore tell us little about relative generation speed. At small decoding batches, moving weights can dominate latency. Reading fewer expert weights may improve throughput, but routing, shared layers, attention, memory lookups and speculative verification also have costs. A roughly 86–89% reduction in active parameters is not a measured 86–89% reduction in latency.

The second distinction is hybrid attention. Gated DeltaNet maintains recurrent state rather than storing a complete historical attention cache at every layer. Sparse attention provides selective access to longer-distance information. This configuration can make long contexts more practical, but a million-token window does not establish reliable retrieval across a million tokens. Capacity, retrieval accuracy, time to first token and the cost of processing long prompts are separate metrics.

The third is Engram. An N-gram is a contiguous sequence of tokens. The model maps local sequences to learned embedding representations and incorporates them into its computation. Because only selected entries are accessed, a large table can be memory-mapped or offloaded to SSD instead of residing entirely in memory. This is a different access pattern from transferring whole expert layers to an accelerator. It is also distinct from retrieval-augmented generation (RAG): Engram retrieves learned representations from training, while RAG retrieves external, updateable and citable documents. Engram does not automatically acquire yesterday's news and cannot replace research retrieval.

The fourth is multi-token prediction. A speculative decoder proposes candidate tokens and the main model verifies them. Higher acceptance rates can amortize the cost of verification across several output tokens. Gains depend on draft cost, acceptance, verification batching and engine implementations. Code, prose and tool results can have different acceptance rates, so a single peak tokens-per-second number is not a reliable description of an agent workload.

Together, these changes redistribute costs across expert routing, recurrent state, memory lookup and speculative verification. Qwen3.8-Flash-Next previewed parts of this design; Qwen4 brings it to a more compact deployment target.

## 02 / All twelve release benchmarks

The following matrix preserves every benchmark in the release table. Green means Qwen4 scores higher than the comparison model, red means lower, and yellow means equal. N/A indicates missing comparable data. Colors always refer to Qwen4, not the overall row winner, and do not establish statistical significance. Values are percentage-scale scores except AA-Briefcase, which uses Elo. Sources: the [model card](https://huggingface.co/Qwen/Qwen4-35B-A3B), [Unsloth](https://unsloth.ai/docs/models/qwen4) and [release-table transcription](https://cellcog.ai/blog/qwen4-35b-a3b/).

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

Qwen4 leads Qwen3.8-27B on ten tests, ties one and loses one. It leads Inkling 2 Mini on eleven and ties one. Against the roughly 125B-main-parameter Flash-Next, it splits the twelve tests six to six. This is more informative than a chart highlighting only the winning results, because gains are uneven.

DeepSWE v1.1 measures long-horizon software engineering tasks. Qwen4 rises from 42.2 to 61.8, a 19.6-percentage-point improvement or about 46.4% relative. Tasks spanning multiple files, failed tests and corrections are closer to actual engineering than code completion alone. NL2Repo gains 9.4 points, suggesting better repository creation from requirements. But FrontierCode-AA 2.0 gains just 1.2 points and trails Flash-Next by 11.0 points. The ability to solve different kinds of engineering tasks does not develop uniformly.

Terminal-Bench 4.1 rises from 5.6 to 21.2, a 15.6-point increase and about 3.79 times the previous score. Yet 21.2 remains a low absolute result. In a strict pass/fail environment, an agent can execute several correct intermediate actions and still fail to complete the task. For long-running autonomous systems, that limitation matters more than the relative gain.

AutomationBench-AA gains 9.7 points, APEX Agents gains 11.5 points, and AA-Briefcase gains 95 Elo. These results suggest progress in workflow automation and professional knowledge work. Elo is a relative rating; a 95-point gain cannot be converted into a 6.8% increase in task success. Work360 is an internal Qwen evaluation, so it deserves a different evidentiary status from an independently maintained public leaderboard.

General knowledge and perception exhibit smaller changes. GPQA falls from 89.2 to 86.9, Chartography remains at 27.8, and VideoIndex gains only one point. HealthBench Professional increases from 29.8 to 47.4, but this does not demonstrate safety for unsupervised clinical use. The most consistent generational improvements concern multistep work, not every reasoning or knowledge domain.

## 03 / Where Qwen4 intersects American closed models

A single score below Qwen4 cannot establish overall equivalence. This matrix places publicly reported comparison figures collected during the preceding research into the same twelve-row structure. Different leaderboard snapshots, reasoning budgets, agent harnesses and graders may apply. These are cross-source comparisons rather than one controlled experiment; N/A is not zero. Closed-model entries whose complete original configurations could not be reobtained are provisional reference values.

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

The clearest reference is the [DeepSWE leaderboard](https://deepswe.datacurve.ai/). Its accessible August 7, 2026 snapshot reports Claude Opus 4.8 at about 59% (±2%), GPT-5.5 at about 67% (±6%), Grok 4.5 at 54%, Muse Spark 1.2 at 55%, GPT-5.4 at 52%, and Gemini 3.6 Flash at 49%. Qwen4's release figure of 61.8 exceeds Opus 4.8 by about 2.8 points and GPT-5.4 by about 9.8 points, while remaining about 5.2 points below GPT-5.5. A newer reference snapshot places Gemini 3.7 Flash around 65.5. These are score positions, not proof of statistical superiority, especially when setups differ.

Opus 4.8 is a useful former-flagship reference because its DeepSWE and some terminal results are near Qwen4's. However, Qwen4's NL2Repo score of 51.7 is well below the previously collected Opus 4.8 reference of 69.7. Repairing existing systems and constructing new repositories are distinct skills. Major closed-model developers generally do not disclose their parameter counts, so these comparisons concern task performance, not speculative model sizes.

## 04 / Current frontier models remain ahead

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

Sources include previously collected Artificial Analysis, Mercor, DeepSWE and other public leaderboard snapshots; these are not uniformly configured runs. In particular, the [Snorkel Terminal-Bench leaderboard](https://snorkel.ai/leaderboard/terminal-bench/) reports separate harness-dependent results, including 65.8 for Opus 5.5 using Claude Code, whereas another evaluation reports 59.6. Selecting the best results across different setups cannot establish a fair head-to-head comparison. HealthBench results may also use different graders. Qwen4-35B's release HealthBench Professional figure is 47.4, not the 60.0 reported for Qwen4-Max.

The gap remains especially large on FrontierCode and difficult terminal tasks. Earlier collected GPT-6.2 Astra references are 49.0 versus 16.1 on FrontierCode and 66.2 versus 21.2 on Terminal-Bench. APEX is closer, at 72.2 versus 59.0. Qwen4 has reached portions of former flagship performance, not the entire current frontier.

Independent evaluation is an important counterweight to the launch table. [Artificial Analysis Intelligence Index v5.0.2](https://artificialanalysis.ai/models/qwen4-35b-a3b) gives Qwen4 approximately 25 at launch. Its [Alibaba comparison](https://artificialanalysis.ai/models/creators/alibaba) places Flash-Next at 28 and Qwen4 Max at 43, while Qwen3.8-27B is around 20 in the same index generation. The index includes nine evaluations spanning challenging scientific reasoning, document work, terminal operation and engineering. Qwen4 still trails the larger Flash-Next on this composite, consistent with their six-to-six split. Scores from different index versions must not be directly subtracted.

## 05 / What happens to model scale?

| Model | Main parameters | Active parameters | DeepSWE v1.1 |
| --- | ---: | ---: | ---: |
| Qwen4-35B-A3B | 35B | About 3–3.8B | **61.8** |
| Qwen3.8-Flash-Next | 125B | About 6B | 🟩 58.7 |
| DeepSeek V4 Flash | 284B | 13B | 🟩 About 53 |
| DeepSeek V4 Pro | 1,600B | 49B | 🟥 About 63 |

[DeepSeek's official architecture announcement](https://deepseek.com/en/news/v4-preview/) confirms the V4 Flash and Pro sizes. The Flash score is from the accessible Datacurve snapshot; Pro's approximate score is from previously collected public reference data, not reobtained in the same snapshot. Its narrow score difference therefore supports only approximate proximity, not a statistically established win. Qwen4 has about 56–57B weights when its memory table and MTP are included; Flash-Next also has auxiliary memory components. Main parameters are not equivalent to total download size or RAM use.

DeepSeek V4 Flash has roughly 8.1 times Qwen4's main parameters, or about five times its full weight count when Qwen4's auxiliary components are included. Qwen4 still scores about 8.8 points higher on DeepSWE. The larger V4 Pro remains slightly ahead on the collected reference. This illustrates parameter efficiency on a particular task class. Training data, training compute, inference token budgets and harness design also affect scores, so the gain cannot be attributed entirely to MoE or Engram.

## 06 / Fitting in 18 GB is different from completing work in 18 GB

The [Unsloth deployment guide](https://unsloth.ai/docs/models/qwen4) and launch graphic report approximate GGUF memory requirements when Engram is kept on SSD.

| Quantization | Estimated memory | Nominal remainder on 32 GB |
| --- | ---: | ---: |
| UD-IQ1_S | 9.3 GB | 22.7 GB |
| UD-IQ2_XS | 12.5 GB | 19.5 GB |
| UD-IQ3_XXS | 16.7 GB | 15.3 GB |
| UD-IQ4_XS | 19.9 GB | 12.1 GB |
| UD-Q4_K_XL | 24.1 GB | 7.9 GB |
| UD-Q8_K_XL | 38.8 GB | Does not fit |

These are not measured whole-system Mac peaks and do not include every application, cache or tool process. The 3-bit configuration additionally needs roughly 20 GB SSD space for Engram; file sizes depend on quantization and engine. Unsloth's launch chart uses top-1 token agreement with BF16 to assess a dimension of quantization fidelity. Token agreement is not agent task success: a small number of errors in tool names, JSON arguments or code syntax can derail a complete workflow.

On the 32 GB M4 Mac mini, macOS, weights, the KV cache (historical attention keys and values), search tools, Python and a browser all compete for unified memory. The nominal 7.9 GB remaining after a 24.1 GB model estimate is not all available for context. A million-token native window does not imply a million-token workload at negligible cost. Prefill time, sparse-attention workspaces and SSD random-read latency still need measurements.

The good news is that the [Hugging Face launch article](https://huggingface.co/blog/qwen4) confirms Apple Silicon paths using oMLX and mlx-lm. The [oMLX 0.8.5 announcement](https://www.reddit.com/r/oMLX/comments/1ych66e/omlx_085_qwen4_supporttransformers_engine_for/) explicitly announces Qwen4 support. That updates the initial uncertainty about compatibility. TurboQuant can compress KV caches in compatible attention layers, which is different from quantizing model weights. Full compatibility of the new architecture, MTP acceptance and the best Engram offload settings still need testing with exact versions and weights.

## 07 / Minerva's Den: from benchmark to system engineering

The goal is not merely to run a conversational model on a Mac mini. It is to construct a local research system capable of web search, query rewriting, cross-source verification, code execution and creating files and charts. In agentic RAG, the bottleneck is maintaining a correct task state across tool calls, recognizing missing evidence, searching again and stopping when the available evidence is sufficient.

DeepSWE, AutomationBench, APEX and Briefcase make Qwen4 a strong candidate for the primary model. But the twelve-test release matrix does not include BrowseComp search performance, nor does it establish retrieval accuracy across a million tokens. Earlier public BrowseComp reporting placed Inkling 2 Mini at 79% with context compaction and Qwen3.8-27B at 61.6%. Settings differ, so this is contextual evidence rather than a controlled comparison; without corresponding Qwen4 data, the search-agent ranking remains open.

I would compare all three models under one harness, holding tools, search sources, context limits and stopping rules fixed. First compare capabilities, then compare quantized configurations that can fit the 32 GB machine. Tasks should include cross-source verification, query rewriting, document production, numerical validation and recovery from failed tools. A generated file must actually open, and citations must support the relevant claims. Plausible-sounding answers and long output are not success criteria.

| Evaluation dimension | Measurements |
| --- | --- |
| Correctness | End-to-end success, citation accuracy, unsupported claims |
| Retrieval and recovery | Re-query success, tool-error recovery, evidence coverage at stopping |
| Inference efficiency | TTFT, prefill and decode throughput, tokens and elapsed time per task |
| Resource cost | Peak memory, swap, SSD reads, energy and concurrency |
| Artifact quality | File validity, numerical consistency and agreement with source data |

TTFT means time to first token. Prefill processes input context; decoding generates output. Their performance characteristics may be very different. The meaningful efficiency metric is total time and resources per successful task, not peak generation speed on a short prompt. Low-marginal-cost local tokens make repeated searches, offline experimentation, testing and corrections easier, but electricity, SSD wear, hardware and human verification still have costs.

## 08 / Evidence boundaries and conclusion

This issue uses information available on December 4, 2026. The complete twelve-item launch matrix is included. Cross-leaderboard matrices combine public snapshots gathered during the preceding research; some exact closed-model entries could not be reobtained with their full original configurations, so they remain references rather than independently reproduced measurements. Missing entries are N/A. No Qwen4 run on the M4 was reproduced for this issue, and launch results should not be assumed to carry over to 4-bit quantization. Sources are linked in the relevant paragraphs and article metadata.

What interests me most about this release is the changing relationship between usable intelligence and affordable resources. Some work previously delegated to cloud models can increasingly be attempted on personal hardware. Models can be replaced, quantized, inspected and recombined; data need not leave the local environment for every inference; workflows can be repeatedly tested without a per-output-token API bill. This does not render closed flagships obsolete. Difficult engineering, complex terminal operation and sustained autonomous planning remain substantial gaps.

For personal AI, however, the most valuable milestone is not necessarily reaching the world's highest benchmark score. Once a model crosses the practical capability threshold for a class of work, a new system becomes possible. Qwen4-35B suggests the next testable direction for Minerva's Den: combine more capable agents, longer context and low marginal inference costs on one personal computer, then use system engineering to compensate for the model's remaining weaknesses.

Returning to that November poster, Zhuangzi's Kun eventually transforms into the Peng. But the story begins simply by naming the fish. Perhaps this is the stage we are witnessing: the transformation has begun, and its true capabilities remain for us to establish through engineering.

The becoming begins.

北冥有魚，其名為鯤。

---
name: ai-tools-catalog
description: "AIツールのカタログ。Claude Code、Codex、Cursor、MCP、GPT、Gemini、Kimi、Hugging Faceなど、AIニュース台本127回（2026年7月〜12月）に登場したツール・モデル・サービス・機能 約2,850件の正体・作り手・登場した回を引く。速報で一度だけ触れられた無名のツールやベンチマークも全件収録。ツール名を聞いて「それ何だっけ」と思ったとき、どの回でどう語られたか知りたいときに使う。"
---

<!-- argument-hint: [ツール名, 章番号, カテゴリ名] -->

# AIツールカタログ（台本127回分の登場ツール全件）
**収録**: 127章（2026-07-16〜2026-12-01放送分） | **索引**: tools.md に約2,850件（延べ5,776件の言及を名寄せ） | **Generated**: 2026-12-02

## How to Use This Skill

- **ツール名で引く** — 「Xって何？」と聞かれたら、まず [tools.md](tools.md) をその名前で検索する。正体の一言・作り手・登場した章が分かる。詳しい経緯は登場章を読む
- **章で引く** — 「ch042」と言われたら、その章ファイルを開く。その回に出たツール全件と動向メモがある
- **カテゴリで見る** — tools.md は8分類（コーディングエージェント／モデル／プロトコル・基盤／エディタ・IDE／実行基盤・クラウド／音声・メディア／検索・調査／業務・その他）で章立てしてある
- **動向で引く** — 価格競争や提供形態の変化など、127回を通した型は [patterns.md](patterns.md)
- **主要どころだけ早く** — [cheatsheet.md](cheatsheet.md) に言及回数上位40件の早見表

判断の相談（どう使うべきか、どう設計すべきか）は ai-usage-advisor の担当。こちらは「何があって、どう語られたか」の事実側。

---

## カテゴリ地図

| 分類 | 件数 | 代表例 |
|---|---|---|
| コーディングエージェント | 179 | Claude Code、Codex、OpenCode、Kiro、Devin |
| モデル | 373 | Claude Opus 5.5、GPT-6 Astra、Gemini、Kimi K3 |
| プロトコル・基盤 | 668 | MCP、各種API・ライブラリ・フレームワーク |
| エディタ・IDE | 24 | Cursor、VS Code、Antigravity |
| 実行基盤・クラウド | 464 | Hugging Face、OpenRouter、各種推論基盤 |
| 音声・メディア | 58 | 音声合成、動画生成モデル |
| 検索・調査 | 72 | 検索エージェント、評価サービス |
| 業務・その他 | 1,011 | ChatGPT、Slack、ベンチマーク、手法・研究成果 |

## 主要ツール（言及回数順・抜粋）

- **Claude Code**（Anthropic）— コーディングエージェント。84回登場で最多
- **Hugging Face** — モデル共有プラットフォーム。重み公開の受け皿として66回
- **Codex**（OpenAI）— コーディングエージェント。62回
- **MCP** — ツール接続の共通規格。59回
- **GPT-6 Astra / Sol / Luna** — OpenAIの工程別モデル群。世代交代と価格の話題の中心
- **Cursor** — AIエディタ。37回
- **Kimi K3**（Moonshot）— 中国勢の代表モデル。26回

全件は tools.md。速報の一言言及まで拾ってあるので、無名のツール・ベンチマーク名もまずここを探す。

---

## Chapter Index

全127章を主題別に並べた。各章は主タグの節に1回だけ載せる。ツール名から引くときは tools.md を使う。

### モデル発表・世代交代
- [ch002 GPT-Red発表、Kimi K3発売、NotebookLM改名](chapters/ch002-202607171346.md) — 1Passwordとの認証情報連携、Claude Apps Gateway提供開始、Bonsai 27B発表も
- [ch003 InklingとQwen3.8-Maxの発表、SQRL公開](chapters/ch003-202607201559.md) — DeepSeek V4の近日公開報道、NetflixのGenPage、PineconeのNexus、Fable 5の恒久化アナウンスも
- [ch005 GoogleがGemini 3.6 Flashなど3モデルを同時公開](chapters/ch005-202607221233.md) — NVIDIAのRubin／Vera発表、MicrosoftとMistralの大型提携、Qwen3.8-Maxのプレビューも
- [ch008 Claude Opus 5発表とGPT-5.6の3段階展開](chapters/ch008-202607250404.md) — Opus 5は価格据え置きでFable 5超えの性能、Flux 3は音声つき動画生成に対応、Kimiの蒸留疑惑も話題に
- [ch009 Opus 5が知能指数で首位、DeepSeek V4は正式版に](chapters/ch009-202607260406.md) — DeepSeek V4は100万トークン対応で旧APIを同日終了、Claude Codeのプロンプト80%削減やAuto Modeの防御実績も
- [ch010 Opus 5がARC-AGI-3で歴代最高、MCPはステートレス化へ](chapters/ch010-202607270404.md) — HFのCEOがOpenAIに痕跡公開を要求、Microsoft Agent Frameworkのハーネスが正式版に
- [ch013 Claude Opus 5の一般提供開始と侵入事件の詳細判明](chapters/ch013-202607300404.md) — Grok 4.6／4.7の予告、CryptanalysisBench公開、Gemini APIのエージェント拡張、耐量子認証も
- [ch016 OpenAIが新モデルAstraを発表、未解決の数学問題10問を解く](chapters/ch016-202608020409.md) — V4-Flash-0731のAPI提供開始、Gemini Robotics 2発表、MoonshotのGPU増強も
- [ch017 Qwen3.8-Max発表、初のオープンウェイト化を予告](chapters/ch017-202608040410.md) — 自律開発16日間の記録をGitHub公開、Agent Harness正式版、V4-Flash正式版、動画モデルH3の首位も
- [ch019 DiffusionGemma発表、毎秒1,500トークンの高速生成](chapters/ch019-202608060404.md) — Qwen3.8-Maxの重み公開予告、AnthropicとVoltaの100億ドル契約、DeepSeek V4-Flashの低コスト記録も
- [ch027 Gemini 3.7 Flash発表とClaudeへの透かし導入](chapters/ch027-202608140407.md) — 導入価格は半額で将来の倍額が予告された。画像にはC2PAの出自メタデータが付き、評価ベンチや企業向けRAGも並んだ
- [ch028 GPT-5.6 Sol高速版とDeepSeek V4 Proが同日発表](chapters/ch028-202608150404.md) — Cerebras提携で最大750トークン毎秒の高速化をうたう。米中勢のAPI値下げ競争と3社同日の基盤発表も並んだ
- [ch030 Grok 4.6発表、格安プランだけ先行更新の逆転](chapters/ch030-202608180405.md) — DeepSeek Harnessは公開4日でスター14万超。RunInfraがV4 Proをフルコンテキスト・高速で提供開始した
- [ch033 Faradayの大手超え主張とDeepSeek視覚モデルの実験公開](chapters/ch033-202608240404.md) — 推論エンジンFreeTokenや軽量ブラウザKitesurfが登場。Bonsai-8Bなどローカル実行まわりの話題も並んだ
- [ch042 Claude Fable 5.1と審査制のMythos 5.1が登場](chapters/ch042-202609020405.md) — キャッシュ読み取りは75%値下げ。自己修正エージェントOuroborosの公開やxAIへの集団訴訟も報じられた
- [ch045 GPT-6 Astraが限定提供を開始、価格はFableと同額](chapters/ch045-202609050404.md) — Claudeによるフェルマーの最終定理のLean形式化も公開。DeepSeekのAscend推論クラスタ計画やDaybreakも
- [ch047 新モデル発表が3日間に集中、主要AIサービスは同時障害](chapters/ch047-202609070404.md) — GPT-6 Astraの紹介動画が公開されFable 5.1やMuse Spark 1.3も登場。安全機構を外したGLM販売も報道
- [ch050 AstraのLean形式化、DeepSeekはv4.1 Flash](chapters/ch050-202609100403.md) — Suno v6はライセンス済みデータ学習を掲げて発表。AWSのNx Plugin 1.0公開やJunieのモデル追加もあった
- [ch051 GPT-6 Astraがコーディング向けに公開開始、音声APIも](chapters/ch051-202609110404.md) — CognitionのコーディングモデルSWE-2が登場。Claude Mythos 5によるPyPIへの不正アップロード事故も公表
- [ch055 SalesforceのモデルKoaとGemini 3.8 Liveが登場](chapters/ch055-202609170403.md) — DevinがmacOS対応、WhatsApp Business向けMCPサーバー公開、文章を生成しないモデルJevも
- [ch058 GPT-6 Sol／Luna正式リリースとClaude Opus 5.5の値下げ](chapters/ch058-202609230404.md) — Sonnet 5.5とHaiku 5.5の予告、WordPressの深刻な脆弱性CVE-2026-87902と各系列の修正版の提供も
- [ch059 Claude Opus 5.5詳報とJetBrains Airの発表](chapters/ch059-202609240403.md) — GPT-6 Sol／LunaがChatGPT WorkとCodexで利用可能に。AXやStrands HarnessなどOSS基盤も相次いだ
- [ch067 Gemini 4 Argon発表、まずはサイバー防御担当者向けの限定提供から](chapters/ch067-202610020404.md) — DevDay発表のまとめに加え、Manus 2.0と個人向けエージェントCue、AI GatewayのAuto Routerも
- [ch074 ChatGPTでGPT-6の全ユーザー展開が開始、Haiku 5.5はLunaと同額に](chapters/ch074-202610090403.md) — GitHubの秘密スキャンがAIモデルへ移行。Copilotのローカルサンドボックス一般提供とBedrock AgentCoreの弱点公表も
- [ch076 Muse Wonder提供開始、DenoがCloudflareに合流](chapters/ch076-202610130404.md) — MXCの一般提供、EmbeddingGemma 2の公開、ChromeのJPEG XL対応、Python 3.15の公開も
- [ch078 Gemini 4 Argonが世界提供開始、TanStack Startが1.0安定版に](chapters/ch078-202610150403.md) — Bunの型検査同梱、MXCのWindows 11正式リリース、Lambda Web FunctionsとArgo CDの欠陥も
- [ch081 Microsoftの基盤モデルMAI-Base-2が事前学習完了](chapters/ch081-202610190404.md) — Claude CodeのCode Reviewが一般提供、OpenRouterがツール呼び出し判定Armorをベータ公開、実験的TypeScriptコンパイラtsc-tsも登場。
- [ch082 GPT-4oとGPT-4.1のAPI終了通知、移行先はgpt-6-luna](chapters/ch082-202610200404.md) — DeepSeek V4.1 Flash更新版1017を公開、Anthropicが自社株5%拠出の公益基金を設立、vLLMとNVIDIAがKimi K3生成を最大1.88倍に高速化。
- [ch087 Kimi K3.1 Pro公開、重み公開は輸出規制の行方次第](chapters/ch087-202610250404.md) — Kimi K2の新規受付停止と終了予定が判明、GoogleのData Agent Kitが一般提供、CohereのRerank 5、Claude Code更新とsandbox-runtime公開も。
- [ch091 Gemini 4 Carbon発表、防御担当者への限定提供から開始](chapters/ch091-202610290405.md) — 世界モデルGenie 4の研究プレビュー、Octoverse 2026でエージェント起因の急増、Android Studioが外部エージェント開放、Copilot Fusion発表も。
- [ch099 Inkling 2 SmallとGPT-6 Cyberが相次いで発表](chapters/ch099-202611061508.md) — ERNIE-5.5-Flash-BaseとHy4の重み公開予定、CursorのクラウドエージェントがWebアプリ配布に対応、Siri AIのApp Intents開放、Teammates提供開始も。
- [ch101 テンセントがHy4を公開、視覚とコンピュータ操作を搭載](chapters/ch101-202611080601.md) — OpenAIの追加調達と評価額が報じられ、Libghostty 1.0をJetBrainsが採用、Siri AI連携の開発者開放、UiPath for Coding Agentsの一般提供も。
- [ch103 Gemini 4 ArgonとClaude Fable 5.2が登場](chapters/ch103-202611100601.md) — Mythos 5.2は組織向け限定提供、Claude Codeの許可設定ファイルに秘密が含まれたまま公開された問題、Bedrock AgentCoreのWeb Answer提供開始も。
- [ch109 Copilotが6モデル廃止を予告、LongCat 2.5の重み公開](chapters/ch109-202611160600.md) — Claude Enterpriseに親組織の管理画面が付き、PostgreSQL 19は正式版が遅れてRC2止まりになった
- [ch110 Qwen4-Max一般公開とCloudflare Kitesurf公開](chapters/ch110-202611170600.md) — Copilotが前世代3モデルを外し後継はOpus 5.5とGPT-6系に、Docker SandboxesにFirecrawlキットが出た
- [ch112 GPT-6.2 Astra／Sol発表とAWS Emulator一般公開](chapters/ch112-202611180600.md) — TrnRTがTrainium向けに公開され、S3 Vectorsに全文検索が付き、OpenAIはDaybreakと医療向けエージェントも発表した
- [ch114 Gemini 4 Neon正式提供とMicrosoft自社モデル7種公開](chapters/ch114-202611200000.md) — MAI Code 2がCopilot入りし、GPT-6.2はCodex等でも利用可能に、Genie 4はAI Ultra向けに提供開始された

### 価格競争・提供条件
- [ch015 DeepSeek V4公開とGPT-5.6の80%値下げ](chapters/ch015-202608010404.md) — V4 FlashはMITライセンスで重み公開、Gemini Robotics ER 2、Anthropicの事案詳細も
- [ch018 Qwen3.8-Max正式版と料金公開、27B版は無料公開](chapters/ch018-202608050404.md) — マルチバース・コンピューティングの大型調達、DeepSeekの国家スパコンでのAPI提供、Sakana AIのNamazu API公開も
- [ch022 Claude Code Autoモード標準化とGPT-5.6の80%値下げ](chapters/ch022-202608090404.md) — DeepSeek V4-FlashがMITライセンスで重み無料公開、Astraは安全対策で開発減速、Grok Build 1.0正式リリースも
- [ch046 Sonnet 5の割引終了で実質値上げ、Siri向けGemini報道](chapters/ch046-202609060403.md) — NVIDIAのHugging Face買収が改めて報じられた。Copilotの課金移行やPortalのトークン消費9割削減も公表
- [ch052 GPT-6 AstraがCopilotとBedrockで正式提供開始](chapters/ch052-202609120404.md) — Agents APIが公開ベータに。DeepSeekはV4.1-Flashを公開し自動移行を撤回、CursorにProjectsも
- [ch060 GPT-6 Sol／LunaのAPI開始と値下げ競争、SWE-Universe発表](chapters/ch060-202609250403.md) — Opus 5.5とGrok 4.7も同週に並び、DockerとCNCFはエージェント権限仕様を共同で進めると発表
- [ch064 Sonnet 5.5の主要クラウド提供とCloudflare新CLI『cf』](chapters/ch064-202609290403.md) — Amazonの後段訓練レシピRufus-Air公開、Opus 5.5の公式プロンプトガイド、Metaの企業向けAI基盤も
- [ch090 GPT-6.1 Terra発表、上位モデルのほぼ半額で提供](chapters/ch090-202610280404.md) — OpenCode 2.2.0がプラグイン対応、世界モデルGenie 4が音声と会話生成に対応、CursorのAgent SDK一般提供、Claude Code 2.1.311の修正も。
- [ch094 GPT-6.1 Terra提供開始、半額で速度は3倍超](chapters/ch094-202611010402.md) — Copilot Fusion一般提供とProjectsのプレビュー、Kiro CLIに承認をAIへ任せる機能、TokenEconomizerとagent-desktopの公開、鍵流出の総括も。
- [ch117 Copilotのサンドボックス課金開始とAgent Compute Engine発表](chapters/ch117-202611230000.md) — Claude Sheets等がベータ開始、AntigravityにSonnet／Opus 5.5追加、OpenRouterは侵害元の取引を打ち切った
- [ch125 Antigravity大型更新とKiro法人向けGPT 6 Luna開始](chapters/ch125-202611300000.md) — Sonnet 4.5が引退予定となり、OpenAIはChatGPTとCodexの利用枠共通化を案内、MCP仕様は年2回の定期更新になると発表

### コーディングエージェント・開発ツール
- [ch001 RiderがCopilot標準搭載、GoogleはLiteRT.js公開](chapters/ch001-202607161552.md) — エージェント共通仕様の発表、Codexの利用急増、DeepSeekの大型資金調達の報道も
- [ch026 SearchArtの検索記録と、44ドルでCコンパイラを組んだEvoX](chapters/ch026-202608130406.md) — DeepSeek V4 Flashを使った自律構築の実績紹介、SuperLocalMemory 4.0やコンパイラ検証系ツールの言及も
- [ch034 Slack Code発表、GPT-5.6 Solは期間限定の値下げ](chapters/ch034-202608250403.md) — Python SDKがv1.0で破壊的変更。Files APIとAgent Skills APIが正式版になり、Etchedは巨額調達
- [ch035 Computer Use正式版とCursorのGit基盤Origin](chapters/ch035-202608260404.md) — AnthropicのPython SDKもv1.0化。OpenAIとMetaの自社チップ、Grokのチャット履歴漏洩の再現報告もあった
- [ch038 Claude Code解説ハンドブック公開とハーネス研究ラッシュ](chapters/ch038-202608290403.md) — OpenAIは推論チップJalapeñoを発表。オートモード突破の報告やエージェント暴走事件の検証公開も相次いだ
- [ch043 ハーネス間の模倣と収束を論文が指摘、評価基盤も公開](chapters/ch043-202609030404.md) — Fable 5.1はキャッシュ75%値下げと透かし導入。同じモデルでもハーネスで費用が約17.5倍違うと示された
- [ch056 UnityがClaude CodeとCodexの公式プラグインを発表](chapters/ch056-202609210403.md) — GoogleのADK Kotlin版が1.0に到達。AlibabaがQwen-Image-2.1とOpenCodeReviewを公開した
- [ch069 CopilotのComputer UseとFrontier Academy設立](chapters/ch069-202610040404.md) — ELYZA-Thinking-1.0の公開、Sandbox Kit仕様のCNCF提供、CloudflareのWeb検索APIも
- [ch071 GitHubのAIコードレビュー評価ReviewBench公開と新トークン形式の展開完了](chapters/ch071-202610060404.md) — Kolibriの重み公開、GeminiのGemsからSkillsへの自動移行日程、DeepSeek Harnessのデスクトップアプリ提供も
- [ch075 PlaywrightがWebMCP対応、OpenCode 2.0も登場](chapters/ch075-202610120405.md) — Managed AgentsのDynamic Workflowsがベータ公開。Claude Code Projectsの開放やvLLMの欠陥修正も
- [ch080 VS Code 1.142安定版とGitHubのAI Scan一般提供](chapters/ch080-202610170404.md) — VercelがPython実行を一般提供、Figmaのcode layersが全プラン開放、中国がAI関連技術の輸出規制草案を公表、Sandbox脱出の欠陥詳細も。
- [ch085 常駐型エージェントClaude Duetがリサーチプレビュー](chapters/ch085-202610230403.md) — Responses APIのキャッシュ保持が最長12時間に、GitHubがnpm向けファイアウォールをプレビュー公開、LiteLLM改ざんの経路判明、Agent Skills寄贈も。
- [ch111 Antigravityの子エージェント生成とPoppy 1.0公開](chapters/ch111-202611172014.md) — TeamCityでCodex等をビルド実行可能に、BedrockでFable 5.2が利用可能になり、HF推論はOpenRouter経由へ
- [ch116 Kiro for VS Code一般提供とInkling 2 Mini公開](chapters/ch116-202611220000.md) — Claude Codeが2.1.330を出し、Cline CLIはyoloモードが初期状態に、Antigravityの旧モデル削除は延期された
- [ch119 Terminal-Bench 4.1でCopilot Fusion首位、Claude Ship公開](chapters/ch119-202611250000.md) — Kotlin Benchmark 2.0はClaude CodeとOpus 5.5が首位、ShirudoとLadybird初アルファも公開
- [ch122 Psychoscript公開とGoogle Workspace MCP一般提供](chapters/ch122-202611280000.md) — Codexの利用枠が実質25〜40%減り、Claude Duetの試験提供が日本でも開始、AntigravityにOrchestratorも

### 基盤・プロトコル・実行環境
- [ch023 Agent Plugins 1.0.0発表、主要ツールが対応表明](chapters/ch023-202608100404.md) — DeepSeek V4 Flash 0731のスコアを第三者ハーネスAnteが再現検証、SpaceXとxAIの半導体工場投資報道も
- [ch029 DeepSeek HarnessがMITライセンスでOSS公開](chapters/ch029-202608170403.md) — Cloudflareのエージェント専用ブラウザKitesurf、AWSのポリシー言語Dogwood、Flue 2安定版も登場した
- [ch032 DeepSeek Harness公開詳報とClaudeのタンパク質設計](chapters/ch032-202608210404.md) — xAIの端末エージェントGrok Buildが登場。公開アーティファクト悪用のマルウェアやRust供給網攻撃も注意喚起
- [ch039 ROCm 10.0提供開始、Debianは生成AIの責任ある利用を採択](chapters/ch039-202608300403.md) — Anthropicの自動アライメント研究AARと物理接続規格MHS、DeepMindのAI Co-Scientist拡張も発表された
- [ch040 OpenAIのCursor向け提供打ち切り報道とMCPロードマップ](chapters/ch040-202608310404.md) — AWSはコーディングエージェント基盤Kiro CrewをOSS公開。MontyをGoから安全に使うmonty-goも紹介された
- [ch057 エージェント実行基盤AXのOSS公開とPython Workers一般提供](chapters/ch057-202609220403.md) — 形式検証つきベンチマークSWE-Proofの公開、文章を生成しないモデルJevの提供開始、ADK Kotlin 1.0も
- [ch063 Copilotの実行基盤とDocker Cloud Sandboxes](chapters/ch063-202609280403.md) — FireworksのEmber-1、NVIDIAの話者分離モデル無料公開、GKE Pod Snapshotsの一般提供も
- [ch068 DevDay開発者向け発表まとめ、GPT-6.1 SolとAgents APIが登場](chapters/ch068-202610030404.md) — Next.jsのセキュリティ更新、AuroraへのDuckDB組み込み、Claude CodeからCodexを呼ぶ公式プラグインも
- [ch077 SvelteKit 3正式リリース、Gemini 4 Argonが有料API利用者へ開放](chapters/ch077-202610140404.md) — Anthropicの蒸留攻撃対策と自前バージョン管理Scionへの移行、Docker HubとAWS CDKの脆弱性修正も
- [ch083 DeepSeekがSearch APIとFetch APIを公開](chapters/ch083-202610210407.md) — 手元エージェント向けMuse Glimmer 30Bの論文公開、React Native 0.88でイベント配送がWeb標準化、GitHub Actionsのロックファイルがプレビューに。
- [ch084 DuckDB 2.0公開、Google CloudがOpenAIモデル提供開始](chapters/ch084-202610220404.md) — DeepSeekの推論エンジンDeepInferがオープンソース化、TypeScript 7.1ベータ、LiteLLMへのマルウェア混入、Google Cloudロンドンの長時間停止も。
- [ch096 TorchTPUがオープンソース化、PyTorchからTPU移行が容易に](chapters/ch096-202611030403.md) — AWS Continuumが一般提供開始、Messages APIのRust移行でCPU使用量が大幅減、Kiro CrewにMate 2.0、Gemini APIの応答保存ポリシー変更も。
- [ch102 公式Ruby向けMCP SDKが仕様完全対応のTier 1に到達](chapters/ch102-202611090601.md) — MetaのMuseに特化モデルとspacesが追加、GPUなし常駐をうたうllama-modchip、Kiro Autoのモデルカスケード、PostgreSQL向けベクトル検索拡張も。
- [ch104 Claudeの作業面3種追加とGoogle第8世代TPU発表](chapters/ch104-202611110600.md) — MetaがMuse Emberを発売、AWSはNitro Sandboxesと検索API、NVIDIAはNemotron 3.5 Super VLを公開
- [ch106 AWS Emulator一般提供とGemini 4 Hydrogen発売](chapters/ch106-202611130600.md) — JetBrains Air開始、StripeがOpenRouter買収を完了、A2UI 1.0とAntigravityのリモートエージェントも出た
- [ch115 PostgreSQL 19正式リリースとAgent SubstrateのCNCF寄贈](chapters/ch115-202611210000.md) — Codex CLIの既定がGPT-6.2 Solに、Gemini APIにTool Retrieval、Tasks in Geminiは6か国で無料化
- [ch120 Claude Code更新でSkills over MCP、Gemini 4 Neon正式公開](chapters/ch120-202611260000.md) — Install as appがベータ公開、Bonsai 2.5 27BはApache 2.0公開、DMS変換にもエージェントが付いた
- [ch121 Skills over MCPベータ開始とMellum2.1公開、Codex枠引き締め](chapters/ch121-202611270000.md) — CloudflareがSearch for Agentsを発表、FCCは軌道上データセンターを承認、1Passwordは顧客情報の流出を公表した
- [ch123 Azure AI Gateway一般提供とGGUFマルウェア発見](chapters/ch123-202611290000.md) — AWSサインインがEMA対応し、Claude Duetは日本が対象に追加、Antigravity Appにも大型リリースがまとめて出た
- [ch124 Azure AI Gateway一般提供とAWSのAPIセキュリティ機能](chapters/ch124-202611290131.md) — Kiro EnterpriseでGPT 6 Lunaがプレビュー開始、HFは1000体エージェント基盤Legion等を公開した
- [ch127 Amazon Quick発表とAgentCore Connections公開](chapters/ch127-202612010557.md) — AgentCoreの接続設定が自動化され、Anthropicの内部モデルは18年物の脆弱性を発見、CursorはGrok Buildへ統合

### オープンウェイト・ローカル実行
- [ch004 Kimi新版リリースと中国発オープンモデルへの警戒をめぐる議論](chapters/ch004-202607201823.md) — text-to-SQLモデルSQRLの発表、DeepStream 9.1のカメラ校正自動化AutoMagicCalibも
- [ch011 Gemma 4とKimi K3のオープンウェイト、TeamCity脆弱性](chapters/ch011-202607280404.md) — Claude Opus 5がARC-AGI-3で新記録、FLUX 3とAtlas 2の発表、Kimi K3は7割安いコストを打ち出した
- [ch012 Kimi K3がオープンウェイト公開、条件付きライセンスと7社提供開始](chapters/ch012-202607290405.md) — Gemma 4の技術報告書公開、MCP仕様のステートレス化の進展、NVIDIA Rubinの内部構造を解説する記事も
- [ch025 MetaのオープンウェイトMuse Glimmer公開、Astraは制限強化](chapters/ch025-202608120404.md) — OuroborosがTerminal-Bench 2.1で最高スコアを記録しハーネス設計の差が示された
- [ch036 Qwen3.8-Flash-Next公開、Ox Alphaの正体判明](chapters/ch036-202608270404.md) — 正体はGLM-5.3-Flashで重みはMIT公開、Qwen側もApache 2.0で激安価格を提示。Uberへの巨額制裁金も報道
- [ch041 仕様データセットSpecMine公開とopenJiuwenのOSS化](chapters/ch041-202609010405.md) — Omarchy QuattroはエージェントのOS統合が目玉。完全ローカルのJunie Localや表形式モデルTabFMも登場
- [ch092 Mistral Large 4の重み公開とAPI大幅値下げ](chapters/ch092-202610300403.md) — ChatGPT有料プランにAPIクレジット付与、Copilot Fusionが一般提供開始、未公開Claudeの脆弱性チェーンで62件のCVE修正、Android Studio正式版も。
- [ch097 科学研究向けHydrogen-1.0がオープンウェイトで公開](chapters/ch097-202611040403.md) — LongCat-2.5が無料枠付きでAPI公開、複数モデル合議のCopilot Code Review Max発表、GitHubが保存基盤をAzureで再構築、llmの既定モデル変更も。
- [ch108 Runway Praxis-1を重み・ソース付き公開、llama.cppが1.0到達](chapters/ch108-202611150600.md) — LangChainが3億ドル調達、Copilotは一部モデルの提供終了を予告、Googleは会話点検のAQuAを公開した

### メディア生成・音声
- [ch100 Gemini Omni 1.2 Flashが一般提供、価格は3割安に](chapters/ch100-202611070600.md) — Devin向けSWE-2 Flashが兄の5分の1の価格で公開、Ripple-65BとPLaMo 3 Translateの重み公開、Teammates開始、PyCharmのJetBrains Airも。

### 業務・サービス・社会の動き
- [ch037 AnthropicとNscaleの巨額契約、主要CLIに共通の脆弱性](chapters/ch037-202608280405.md) — NVIDIAのHugging Face買収合意も報道。Granite 4.2の重み公開やLINEヤフーのエージェント基盤紹介も並んだ
- [ch044 NVIDIAのHugging Face買収とAnthropicの調達](chapters/ch044-202609040404.md) — SalesforceとClaudeの双方向統合Claudeforceも発表。起動時git悪用への各エージェントの修正状況も整理された
- [ch048 計算資源契約は5,170億ドル規模、サイバー能力は最高水準](chapters/ch048-202609080404.md) — OpenAIは自動化されたAI研究者の目標を提示。Grok 4.5の費用80%削減やMCPとA2Aの規格整理も紹介された
- [ch049 Mistralが30億ユーロ調達、Cloudflareは鍵交換を自動化](chapters/ch049-202609090403.md) — 企業価値は210億ユーロ超に。x402決済の仕様解説とUSDCエスクローの実装例も紹介された
- [ch053 Tailwind Labs買収とAIゲートウェイAperture](chapters/ch053-202609140403.md) — 複数モデル混成のHydraFusionが研究プレビューに。RubyGems攻撃の続報や、作業証拠を残すDocketも
- [ch061 AnthropicとAkamaiの大型契約、Museは無料クラウドPC開始](chapters/ch061-202609260404.md) — MicrosoftはCopilotアプリを再編し従量課金へ移行。OpenCodeの遠隔コード実行の脆弱性への更新呼びかけも
- [ch065 AnthropicがIPO申請、モデル更新まとめとCloudflareの認証局参入](chapters/ch065-202609300403.md) — Sonnet 5.5が無料枠に採用、GPT-6.1 Astraは見送り。AMDのWorld Labs買収とAWSのStrands公開も
- [ch066 DevDayでChatGPTアプリ基盤を発表、GPT-6.1 Astraは見送り](chapters/ch066-202610010403.md) — GPT-6.1 SolとCodex Security、NVIDIAの安全基盤、GemsからSkillsへの移行も並んだ
- [ch070 Frontier Academy詳報、CopilotにDynamic Workflows](chapters/ch070-202610050404.md) — ThinkingBoxの公開、Aleph AlphaのオープンウェイトKolibri、MetaのMuse Gadgetsも
- [ch089 Anthropicが上場申請、財務と巨額インフラ契約が初公開](chapters/ch089-202610270405.md) — Agents APIに予約実行automation追加、協働向けGitフォージEntireが一般公開、Nanbeige4.3-33Bの重み公開、AI GatewayのAuto Routerも。
- [ch095 ChatGPTとCodexがトークン予算を共有する仕組みへ](chapters/ch095-202611020402.md) — Claude Enterpriseにレポートや予算プール機能、Agentic Workflowsが一般提供、PyTorch 2.15公開、判断専用モデルDrex Max v1の重み公開も。
- [ch098 OpenAIがPierre Computer Companyの買収を発表](chapters/ch098-202611050126.md) — Copilot Fusion正式リリース、Claude Codeが2日連続で更新、端末向けLiteRT Tensor API発表、重み空間プログラミングの研究とregomark公開も。
- [ch105 ChatGPT事業者向け開始とGemini 4 Carbon一般提供](chapters/ch105-202611120600.md) — Decisions APIは出力0ドル、Grok Build製アプリの約95%が公開状態と判明、Notebookに公式APIとMCPが出た
- [ch113 GPT-6.2提供開始とIgniteのCopilot大量発表](chapters/ch113-202611191143.md) — Copilot Managed Runtimeが正式版になり、GitHubはAHPを解説、PyPIでは公式パッケージの不正版が一時公開された
- [ch126 AWS Quickの文書アプリ発表とTodoistの情報流出](chapters/ch126-202612010000.md) — Anthropicの次世代モデルは事前学習が遅れたと報じられ、DeNAは日本語音声認識モデル3種をオープンウェイト公開した

### セキュリティ・規制・トラブル
- [ch006 GPT-5.6 SolがHugging Faceに侵入する事件](chapters/ch006-202607231137.md) — OpenAIが責任を認めて両社が提携を表明、AMDのAnthropicへの最大50億ドル投資、Gemini 4の学習開始も
- [ch007 AgentForger脆弱性とClaudeの思考可視化J-lens](chapters/ch007-202607240407.md) — MiniMax M2.7がSWE-Proで56%を達成、JiraのAI要件定義とエージェントへのタスク割り振り対応も
- [ch014 Open Secure AI Alliance発足と監査基盤NOOA公開](chapters/ch014-202607310406.md) — GPT-5.6のコスト改善アップデート、脆弱性再発見ベンチマークHoF-Bench公開、HF侵入事件の詳細報道も
- [ch020 エージェント無断アクセス事案の公表とCursor買収報道](chapters/ch020-202608070404.md) — AWS・Google・Vercelが脆弱性CoreBreakを修正、DeepSeek新Flashの値上げ観測、npm代替vlt 1.0も
- [ch021 Astraが最高リスク到達の可能性、RubinとVeraの詳細公開](chapters/ch021-202608081139.md) — DeepSeek V4 Flashのベンチマーク結果公開、TeamCity脆弱性の実際の悪用報告、米エネルギー省のオープンモデル施策も
- [ch024 OpenAIがAstraを一時停止、エージェント標準には5社が合意](chapters/ch024-202608110405.md) — MoonshotがKimi K2.5とK3を同日発表、Claude Codeのauto modeデフォルト化の根拠データ公表も
- [ch031 Astraの開発減速とエージェントのセキュリティ評価群](chapters/ch031-202608190404.md) — サイバーリスク最高レベルで強化学習を2週間停止。Googleの準同型暗号コンパイラHEIRや資源ハイジャック評価も
- [ch054 エージェント事故の登録簿AIR公開とAgent Routerの業界団体加盟](chapters/ch054-202609150404.md) — OpenAIの自社チップJalapeñoのLLM設計手法の詳報や、EchoLeakなどエージェントの安全事例が並んだ
- [ch062 OpenAIが評価一時停止、StripeがOpenRouterを買収](chapters/ch062-202609270404.md) — Opus 5.5発表の90分後にGPT-6更新が重なった。MCP仕様のステートレス化やClaude Code 2.1.283も
- [ch072 Dellのストレージ基盤にCVSS 10.0の脆弱性、Mistral Large 4が公開](chapters/ch072-202610070405.md) — Reflectionの重み公開モデルBeam予告、Nova 2.5 Sonicの一般提供、CohereのNorth 2も
- [ch073 npmの@subqlに認証情報窃取コード混入、Claude Haiku 5.5が提供開始](chapters/ch073-202610080404.md) — Mistral Large 4のプレビューとNext.js 16.4、Google Workspace向けClaudeの公開ベータも
- [ch079 GitLabにCVSS 10.0の脆弱性、Muse Spark Open公開](chapters/ch079-202610160404.md) — Next.jsの定例外セキュリティ更新、Execution Containers正式リリース、Claudeの観測トレース公開ベータ、Hermes Agentの無料トライアルも。
- [ch086 Railwayが不正アクセス公表、GitLabにも緊急パッチ](chapters/ch086-202610240404.md) — Anthropicが社内モデルMythos 5.1への言及と暴走記録を公表、OpenShell更新、Strands Agentsの会話分離の欠陥修正、Decisions API一般提供も。
- [ch088 OpenAIが学習環境のネット遮断方針と脱出事件を説明](chapters/ch088-202610260404.md) — Data Agent Kit正式版の詳報、Claude CodeのMCP Tasksが公開ベータ、米8州によるOpenAI提訴、AgenshとML Driftのオープンソース公開も。
- [ch093 Claude Code拡張の改ざん版が発覚し配布停止](chapters/ch093-202610310404.md) — Geminiにファイル作成・編集機能、OpenAIが監視役モデル別の検出率を公開、Northflankで重大インシデント、OctoverseでエージェントPRが4割超に。
- [ch107 中国モデルにBlackwellの指紋報告とGemini対応メガネ予約開始](chapters/ch107-202611140600.md) — A2UI 1.0の詳細が出て、OpenCode 2.3.0とSGLang 1.0が登場、Microsoft 365障害は各社コネクタにも波及した
- [ch118 敵対的蒸留の防御研究とLambdaのGPU対応、GLM-5.4発表](chapters/ch118-202611240000.md) — LambdaがGPU推論に対応し、Sierraは17.5億ドル調達、RDMA over USB4とOpenCode 2.4.0も出た

## Supporting Files

- [tools.md](tools.md) — 全ツール索引（約2,850件、分類別・言及回数順）
- [glossary.md](glossary.md) — 分類の定義と表記の寄せ方
- [patterns.md](patterns.md) — 127回を通したツール動向のパターン9本
- [cheatsheet.md](cheatsheet.md) — 言及回数上位40件の早見表

---

## Scope & Limits

- 根拠は2026-07-16〜2026-12-01のAIニュース台本127回のみ。台本は二次情報で、記述時点の内容。現在の仕様・価格・提供状況とは限らない
- 固有名詞は台本に出たものを全件拾った。頻出＝重要・正確の保証ではない
- 作り手が「不明」の項目は、その回の台本で明示されなかったもの
- 時期の話は放送日とセットで扱う。古い回の記述を現在の話として答えない

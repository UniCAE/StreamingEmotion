<p align="center"><img src="../web/assets/mark.svg" width="88" alt=""></p>

<h1 align="center">Undersay · 观微</h1>

<p align="center"><b>言葉にされなかった感情を、リアルタイムで読み取る。</b><br>
表情、しぐさ、声の調子、話した言葉をまとめて読み、すべて手元の Mac で動きます。</p>

<p align="center">
  <a href="../README.md"><img src="https://img.shields.io/badge/English-14171a?style=flat-square" alt="English"></a>
  <a href="README.zh-CN.md"><img src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-14171a?style=flat-square" alt="简体中文"></a>
  <a href="README.ja.md"><img src="https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-ff6a4d?style=flat-square" alt="日本語"></a>
  <a href="README.ko.md"><img src="https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-14171a?style=flat-square" alt="한국어"></a>
  <a href="README.es.md"><img src="https://img.shields.io/badge/Espa%C3%B1ol-14171a?style=flat-square" alt="Español"></a>
</p>

<p align="center">
  <a href="https://github.com/UniCAE/StreamingEmotion/stargazers"><img src="https://img.shields.io/github/stars/UniCAE/StreamingEmotion?style=flat-square&color=ff6a4d" alt="Stars"></a>
  <a href="https://github.com/UniCAE/StreamingEmotion/actions/workflows/tests.yml"><img src="https://img.shields.io/github/actions/workflow/status/UniCAE/StreamingEmotion/tests.yml?style=flat-square&label=tests" alt="Tests"></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-2f64bd?style=flat-square" alt="License"></a>
  <a href="#start"><img src="https://img.shields.io/badge/platform-macOS%20%C2%B7%20Apple%20Silicon-14171a?style=flat-square&logo=apple" alt="Platform"></a>
  <a href="#start"><img src="https://img.shields.io/badge/python-3.12%2B-3776ab?style=flat-square&logo=python&logoColor=white" alt="Python"></a>
  <a href="../CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-17803d?style=flat-square" alt="PRs welcome"></a>
</p>

<p align="center">
  <a href="#demo">デモ</a> ·
  <a href="#start">クイックスタート</a> ·
  <a href="#how">しくみ</a> ·
  <a href="#numbers">測定結果</a> ·
  <a href="#cloud">クラウドモデル</a> ·
  <a href="../CONTRIBUTING.md">貢献する</a>
</p>

<p align="center"><img src="images/demo.webp" width="100%" alt="Undersay が映画の一場面を解析している画面"></p>
<p align="center"><sub>実際の画面録画（等倍速）。場面は『シャレード』（1963）より。</sub></p>

「本当に助かったよ」は、感謝にも皮肉にもなります。言葉は同じです。違いは、その前に何があったか、どう言ったか、そのとき顔がどう動いたかにあります。Undersay はそれらを同時に読み、**どの感情か、なぜそう言えるか、どの手がかりから分かったか**を示します。

## 特長

- 🎭 **4 つの手がかり、1 つの結論。** 表情、しぐさ、声、言葉を別々に読んでから統合します。どのラベルにも根拠が付きます。
- 🗣️ **行間を読む。** 皮肉、遠回しな断り、隠れた落胆を、キーワード一覧ではなく会話の流れから判断します。
- 🤫 **無言でも分かる。** 下がった口角、ため息、首を振る、指を振る。それだけで十分です。
- ⚡ **リアルタイム。** M4 Max で映像 1 フレームあたり約 13 ミリ秒、1 文あたり約 0.3 秒です。
- 🔒 **標準ではすべてローカル。** 映像も音声も文字も外に出ません。アカウントも API キーも不要です。
- 🔍 **迷いも見せる。** はっきりした判断は全面を色で示し、弱いものは淡い色で「Maybe」と表示します。
- 🌈 **決まった分類に縛られない。** 的確な言葉を同時に複数挙げ、快・不快と活発さの輪の上に置きます。
- 🌏 **中国語と英語に対応。** 音声と画面の両方です。日本語の音声と画面にはまだ対応していません。

<a id="demo"></a>

## デモ

| | |
|:-:|:-:|
| <img src="images/hurt.webp" alt="うろたえ、傷つき、最後に言い返す"><br><sub>うろたえ、傷つき、最後に言い返す</sub> | <img src="images/lonely.webp" alt="言葉より、間と息づかいが多い"><br><sub>言葉より、間と息づかいが多い</sub> |
| <img src="images/afraid.webp" alt="怖いと認め、すぐ冗談で隠す"><br><sub>怖いと認め、すぐ冗談で隠す</sub> | <img src="images/heartbroken.webp" alt="顔、声、言葉がそろって強い"><br><sub>顔、声、言葉がそろって強い</sub> |

10 本のクリップが付属しています。分かりやすいものから、よく聞かないと気づかないものまであります。開始画面で選ぶか、自分の動画を入れるか、カメラを使ってください。

| クリップ | 見どころ | 長さ | 出典 |
|:--|:--|--:|:--|
| [You broke my heart](../web/demos/heart.mp4) | 顔、声、言葉がそろって強い | 13.5 s | [Tears of Steel, Blender Foundation](https://commons.wikimedia.org/wiki/File:Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm) · CC BY 3.0 |
| [Please don't take her away](../web/demos/beg.mp4) | 一言ごとに切実になり、説得が懇願に変わる | 41 s | [Penny Serenade, 1941](https://commons.wikimedia.org/wiki/File:Penny_Serenade_(1941)_by_George_Stevens.webm) · 米国でパブリックドメイン |
| [Everybody's bullying me](../web/demos/bullied.mp4) | うろたえ、傷つき、最後に言い返す | 37.5 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 米国でパブリックドメイン |
| [Admit my hand scares you](../web/demos/robot.mp4) | 否定したあと、認める | 24 s | [Tears of Steel, Blender Foundation](https://commons.wikimedia.org/wiki/File:Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm) · CC BY 3.0 |
| [How about a punch in the nose?](../web/demos/punch.mp4) | 強がる二人は、どちらも不安を抱えている | 33.5 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 米国でパブリックドメイン |
| [You lied to me too](../web/demos/lied.mp4) | 一人は説明し、もう一人はもう信じていない | 37 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 米国でパブリックドメイン |
| [Promise you will never lie](../web/demos/tears.mp4) | 涙は乾かず、声はとても静か | 28 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 米国でパブリックドメイン |
| [Walking home alone](../web/demos/alone.mp4) | 言葉より、間と息づかいが多い | 31.5 s | [GOLDFISH 2016, Christina Xing](https://commons.wikimedia.org/wiki/File:GOLDFISH_(2016)_-_Short_Film.webm) · CC BY 4.0 |
| [Wonderful, in a loathsome way](../web/demos/loathsome.mp4) | ほめ言葉に聞こえて、そうではない | 42 s | [His Girl Friday, 1940](https://commons.wikimedia.org/wiki/File:His_Girl_Friday.webm) · 米国でパブリックドメイン |
| [Scared, so she jokes](../web/demos/joke.mp4) | 怖いと認め、すぐ冗談で隠す | 33.5 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 米国でパブリックドメイン |

<a id="start"></a>

## クイックスタート

Apple シリコン搭載の Mac、Python 3.12 以降、Node.js 20 以降、Google Chrome、約 4 GB の空き容量が必要です。

```bash
git clone https://github.com/UniCAE/StreamingEmotion.git
cd StreamingEmotion
./scripts/setup.sh
./Start.command
```

`setup.sh` は仮想環境を作り、パッケージを入れ、**約 2.9 GB のモデル**を公式の配布元から取得します。各ファイルは固定の SHA-256 で確認します。続いて `Start.command` が Chrome で `http://127.0.0.1:8825` を開きます。

<details>
<summary><b>ダウンロードされるモデル</b></summary>

<br>

| モデル | 用途 | 容量 | 入手元 |
|:--|:--|--:|:--|
| Qwen3-4B-Instruct, 4-bit | 文の理解 | 2.3 GB | [mlx-community](https://huggingface.co/mlx-community/Qwen3-4B-Instruct-2507-4bit) |
| emotion2vec+ base | 声の感情 | 373 MB | [pankotaro](https://huggingface.co/pankotaro/emotion2vec-plus-base-onnx) |
| X-ASR streaming | 中国語と英語の文字起こし | 134 MB | [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) |
| 3D-Speaker ERes2Net | 話者の区別 | 40 MB | [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) |
| MediaPipe face, hand, pose | 特徴点 | 17 MB | [Google](https://ai.google.dev/edge/mediapipe/solutions/guide) |
| MobileFaceNet expression | 表情 | 5 MB | [OpenCV Zoo](https://huggingface.co/opencv/facial_expression_recognition) |

モデルの重みはこのリポジトリに含まれません。ため息と笑い声には macOS 内蔵の音声分類を使い、Xcode コマンドラインツールがあればセットアップ時にコンパイルします。

</details>

<details>
<summary><b>Linux と Windows</b></summary>

<br>

開発と動作確認は Apple シリコンのみです。ローカルの言語モデルは MLX、ため息と笑い声は macOS が必要です。これらがない場合、言葉の解析は明示的な感情語か、キーを設定したクラウドモデルに頼ります。報告やプルリクエストを歓迎します。

</details>

<details>
<summary><b>中国語の場面をさらに 5 つ</b></summary>

<br>

一覧には『烏鴉與麻雀』（1949）と『小城之春』（1948）の 5 場面もあります。中国ではパブリックドメインですが、他の地域では異なる可能性があるため、リポジトリには含めていません。利用できる地域であれば、次のコマンドで取得して切り出せます。`ffmpeg` と、一時的に約 3 GB のダウンロードが必要です。

```bash
.venv/bin/python scripts/demos.py
```

</details>

<a id="how"></a>

## しくみ

```mermaid
flowchart LR
  V([Video]) --> F[Face<br/>landmarks, expression]
  V --> B[Body<br/>pose, hands, head]
  A([Sound]) --> T[Voice<br/>pitch, pace, emotion2vec+]
  A --> N[Sighs, laughter]
  A --> S[Live transcript,<br/>speakers]
  S --> L[Language<br/>Qwen3-4B + earlier turns]
  F & B & T & N & L --> C{{Combine}}
  C --> R([Feeling, reason, evidence])
```

- **映像の処理はブラウザ内で動きます。** Web Worker を使うので、映像がモデルを待つことはありません。音声と言語は、手元で動く小さな Python サービスが受け持ちます。
- **まず事実、次に感情。** 言語モデルは、話し手にとって良いことか悪いことかを決め、次に本当に言いたいこと、最後に感情を判断します。悪い出来事への賛辞は、言い回しではなく事実から皮肉と分かります。
- **しぐさはリズムで見る。** 同じくらいの幅と長さの揺れが続けば首振りです。横を一度見ただけでは数えません。
- **遅れた結果は捨てる。** 重い処理は非同期で、違う瞬間に結果を付けることはありません。
- **手がかりは支え合うだけで、結論を作り出さない。** 弱い手がかりが 1 つだけなら「Maybe」のままです。言葉と表情が食い違うときは、そのまま伝えます。

<a id="numbers"></a>

## 測定結果

メモリ 48 GB の Apple M4 Max で測定しました。

| | 中央値 | 95 パーセンタイル |
|:--|--:|--:|
| 映像 1 フレーム、全映像モデル | 12.7 ms | 24.4 ms |
| 1 文と前後の会話、ローカルモデル | 332 ms | 502 ms |

言葉だけの評価です。このプロジェクトのために書き、開発時の調整には使わなかった中国語と英語の 120 文を使いました。

| 肯定・否定・中立 | 感情の大分類 | 皮肉の適合率 | 皮肉の再現率 |
|:-:|:-:|:-:|:-:|
| 80.0% | 77.5% | 86.7% | 54.2% |

小規模で文字だけの評価なので、ベンチマークではなく、変更で悪化していないかの確認用です。皮肉と判断したときはたいてい当たりますが、皮肉の半分近くを見逃します。次のコマンドで試せます。

```bash
.venv/bin/python scripts/evaluate.py tests/data/heldout.json --show
```

<a id="cloud"></a>

## クラウドモデルを使う

言葉の解析では OpenAI か Anthropic に再判断を頼めます。**Settings** で提供元を選び、キーを貼り付けてください。ローカルの結果はすぐに表示され、返答が届くと更新されます。

送信されるのは、その文と直前の最大 6 文の文字だけです。映像と音声は送りません。キーは手元の `.keys.json` に保存され、読めるのは自分だけです。標準ではオフで、利用枠は自分のものを使います。

## 結果を使う

**More → Export record** で、すべての文と無言の瞬間を JSON に保存できます。

```json
{
  "start": 2.33, "end": 4.48, "who": "S2", "text": "You broke my heart",
  "language": { "manner": "direct", "outcome": "bad", "point": "..." },
  "audio": { "rate": 1.8, "hz": 291, "gain": -6 },
  "tags": [{
    "label": "broken", "family": "sad", "valence": -0.6, "arousal": -0.34,
    "signals": [{ "channel": "language", "text": "..." }]
  }]
}
```

画面全体を動画に録画したり、任意の文を根拠と一緒に 1 コマずつ見直したりもできます。Undersay の起動中は、コマンドラインからファイルを処理できます。

```bash
node scripts/offline.mjs web/demos/heart.mp4 my-review
```

## 使う前に

Undersay が示すのは**表に出た感情であり、その人の本当の気持ちではありません**。文字起こしの誤り、発言の重なり、音楽、暗い照明、横顔は誤判断につながります。表し方は人や文化によっても違います。

採用選考、学生や従業員の評価、うその検出、診断には使わないでください。録画や解析の前に、相手の同意を得てください。EU など一部の地域では、職場や学校での感情認識が法律で制限されています。

## 開発

```bash
npm test                        # signals and fusion, no models needed
.venv/bin/python -m pytest -q   # local service
npm run test:ui                 # the real page in Chrome, needs ffmpeg
```

```
app/       local service: transcription, voice, speakers, language, vendors
web/       interface and all vision, plain JavaScript, no build step
scripts/   setup, clips, evaluation, batch processing
tests/     unit, service and browser tests
```

特に助けが必要なのは、Linux と Windows への対応、対応言語の追加、再現できる誤判断の報告です。[CONTRIBUTING.md](../CONTRIBUTING.md) をご覧ください。

## 引用

```bibtex
@software{undersay2026,
  title  = {Undersay: Real-Time Multimodal Emotion Analysis on a Personal Computer},
  author = {Fei, Hao},
  year   = {2026},
  url    = {https://github.com/UniCAE/StreamingEmotion}
}
```

同じグループの [Awesome-Affective-Computing](https://github.com/UniCAE/Awesome-Affective-Computing) は、クロスモーダル感情計算のサーベイです。

## ライセンスと謝辞

コードは [Apache-2.0](../LICENSE) です。モデルとクリップの条件は [THIRD_PARTY.md](../THIRD_PARTY.md) にあります。

使用しているプロジェクト： [Qwen3](https://github.com/QwenLM/Qwen3), [emotion2vec](https://github.com/ddlBoJack/emotion2vec), [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx), [X-ASR](https://github.com/Gilgamesh-J/X-ASR), [3D-Speaker](https://github.com/modelscope/3D-Speaker), [MediaPipe](https://github.com/google-ai-edge/mediapipe), [OpenCV Zoo](https://github.com/opencv/opencv_zoo), [MLX](https://github.com/ml-explore/mlx). コマ送りの見直し機能は [micro-expression-hud](https://github.com/xuwan8740-source/micro-expression-hud) から着想を得ました。

<p align="center"><a href="https://star-history.com/#UniCAE/StreamingEmotion&Date"><img src="https://api.star-history.com/svg?repos=UniCAE/StreamingEmotion&type=Date" width="600" alt="Star history"></a></p>

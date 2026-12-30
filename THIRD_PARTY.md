# Third-party material

The licence of this repository covers its own code and text. The items below keep their own terms.

## Models

No model weights are stored here. `scripts/setup.sh` downloads each file from the address in `scripts/models.json` and checks its SHA-256.

| Model | Terms |
|:--|:--|
| Qwen3-4B-Instruct-2507 (MLX, 4-bit) | Apache-2.0, [text](licenses/Qwen.LICENSE) |
| emotion2vec+ base (ONNX) | FunASR Model License 1.1, [text](licenses/FunASR.LICENSE). Attribution is required, please read it before commercial use |
| X-ASR streaming zipformer | Apache-2.0 |
| 3D-Speaker ERes2Net | Apache-2.0 |
| MediaPipe face, hand and pose landmarkers | Apache-2.0 |
| OpenCV Zoo facial expression recognition (MobileFaceNet) | Apache-2.0, [text](licenses/opencv-zoo.LICENSE) |

## Packages

Installed from PyPI and npm, not included here. See `requirements.txt` and `package.json`.

## Example clips

Every clip is an excerpt, re-encoded, with the original sound. Some have black borders removed.

| Clip | Source | Terms |
|:--|:--|:--|
| `heart`, `robot` | [Tears of Steel, (CC) Blender Foundation, mango.blender.org](https://commons.wikimedia.org/wiki/File:Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `beg` | [Penny Serenade, 1941](https://commons.wikimedia.org/wiki/File:Penny_Serenade_(1941)_by_George_Stevens.webm) | Public domain in the US |
| `bullied`, `punch`, `lied`, `tears`, `joke` | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) | Public domain in the US |
| `alone` | [GOLDFISH 2016, Christina Xing](https://commons.wikimedia.org/wiki/File:GOLDFISH_(2016)_-_Short_Film.webm) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `loathsome` | [His Girl Friday, 1940](https://commons.wikimedia.org/wiki/File:His_Girl_Friday.webm) | Public domain in the US |

The three US films are marked on Wikimedia Commons as in the public domain in the United States: *Charade* (1963) was published with a defective copyright notice, and the copyrights of *His Girl Friday* (1940) and *Penny Serenade* (1941) were not renewed. Protection may still apply in other countries. The images in `docs/images` show Undersay analysing these clips and follow the same terms.

Clips listed in `web/demos/list.json` but not included here:

- Mixkit 46379 and 25575, [Mixkit Free License](https://mixkit.co/license/). It allows free use but not redistribution of the clip by itself, so `setup.sh` fetches them from Mixkit.
- *Crows and Sparrows* (1949) and *Spring in a Small Town* (1948), public domain in China. Their status elsewhere is unclear, so they are fetched only when you run `scripts/demos.py`.

`tests/fixtures/complaint.mp4` is synthetic speech over a plain background, made for this project.

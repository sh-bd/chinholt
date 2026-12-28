# ChinhoLT

**Real-time Bangla Sign Language recognition, running entirely in your browser.**

ChinhoLT recognises **401 Bangla Sign Language words** from a webcam or a recorded video. Sign a word in front of your camera and the model names it within a moment. Nothing is installed and nothing is uploaded: tracking and recognition both happen inside the browser tab.

|                                  |                                      |
| -------------------------------- | ------------------------------------ |
| Vocabulary                       | 401 words (BdSLW401)                 |
| Top-1 accuracy on unseen signers | **87.5 %**                           |
| Top-5 accuracy on unseen signers | **97.6 %**                           |
| Model size                       | 2.75 M parameters, 3 MB (int8)       |
| Runs on                          | any modern browser, desktop or phone |

## What you will experience in the website

- **Live recognition.** Turn on the camera, raise your hands, sign one word and lower your hands. A live guess appears while you sign and is clearly marked _not final_; the final answer appears when your hands come down, with the top five words and the model's confidence.
- **Continuous mode.** Recognises the last couple of seconds over and over, for signing without pauses.
- **Try a video file.** Upload a recorded clip of a single sign. It is tracked frame by frame and classified as a whole.
- **Practice.** Pick any word, or a random one, and a looping animated figure shows how it is signed, with the left hand in red and the right hand in blue. Copy it beside your camera and the page tells you whether the model agreed. Either hand works.
- **All 401 words.** A searchable vocabulary in Bangla, romanised and English, grouped by topic. Pick a word to watch its sign, no camera needed.
- **Private by design.** No video, image or landmark ever leaves your device.

## How the model works

ChinhoLT never looks at raw pixels. It reads the **skeleton** of the signer (body, arms and every finger joint) and learns how that skeleton moves over time. That keeps it small, fast and private, and much less sensitive to background, lighting, clothing or skin tone.

1. **Track.** MediaPipe Holistic finds 33 body points and 21 points on each hand in every frame. The sign is resampled to 16 frames.
2. **Normalise.** Everything is centred on the shoulders and measured in shoulder widths, so distance to the camera and body size drop out.
3. **Describe.** 57 landmarks (15 face and body, 42 hand) each get 16 features: position, motion, hand shape in the palm's own axes and finger bend. Another 80 features describe whole-frame relations such as fingertip-to-face distances.
4. **Look in space.** Attention lets every landmark look at every other within a frame, building one picture of the pose.
5. **Look in time.** A multi-scale temporal CNN catches short movements, then a Transformer ties the whole sign together.
6. **Decide.** A classifier scores all 401 words.

### Trained to work on people it has never seen

- **Signer-adversarial head.** A second head tries to guess _who_ is signing, and the model is penalised when it can, so it learns the sign rather than the signer.
- **Cross-signer contrastive loss.** The same word from different people is pulled together; different words are pushed apart.
- **Mirror augmentation.** Clips are flipped left to right during training, so a sign is recognised with either hand.
- **Heavy augmentation.** Random rotation, scale, shear, arm length, hand drop-outs and frame holds imitate real cameras and real people.
- **Distillation.** Three independently trained models teach one student, which keeps their accuracy in a single 3 MB model.

### Evaluation

Two of the 18 signers in BdSLW401 (S04 and S08) were held out completely: never trained on and never used to choose settings. All accuracy figures above are measured on those two signers only. The model served on this site uses the same recipe, retrained on all 18 signers.

A live webcam differs from the recorded dataset (lighting, framing, signing speed), so accuracy on the website can be lower than on the test set.

## How the website is built

The site is a static website built with React, TypeScript and [shadcn/ui](https://ui.shadcn.com). There is no backend and no server-side code: everything that does real work runs in the visitor's browser.

| Part                   | Technology                                                                                                                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pose and hand tracking | [MediaPipe](https://github.com/google-ai-edge/mediapipe) HolisticLandmarker (tasks-vision), on the GPU through WebGL with an automatic CPU fallback                               |
| Running the model      | [ONNX Runtime Web](https://onnxruntime.ai) (WebAssembly) inside a Web Worker, so recognition never freezes the page                                                               |
| The model file         | trained in PyTorch, exported to ONNX and quantised to int8, with the precision-sensitive feature layers kept in float32                                                           |
| Sign animations        | one reference clip per word, stored as compact 16-bit landmark data (1.4 MB for all 401 words) and drawn live on an HTML Canvas                                                   |
| Camera and video       | `getUserMedia` for the webcam; uploaded videos are decoded and stepped through by the browser itself                                                                              |
| Interface              | [shadcn/ui](https://ui.shadcn.com) components on Tailwind CSS, light and dark themes, [Anek Bangla](https://fonts.google.com/specimen/Anek+Bangla) for both Bangla and Latin text |
| Build                  | [Vite](https://vite.dev)                                                                                                                                                          |
| Hosting                | static files only, built by GitHub Actions and served from GitHub Pages; the MediaPipe and ONNX runtimes load from the jsDelivr CDN                                               |

Training ran in PyTorch on Kaggle GPUs. The website only ever downloads the finished 3 MB model.

### Run it yourself

Needs Node.js 22.13 or newer.

```bash
npm install
npm run dev       # development server
npm run build     # type-check and build into dist/
npm run preview   # serve the built site
npm run lint
```

The camera only works on `localhost` or over `https://`. Two options in the address help with testing: `?delegate=cpu` keeps the tracker off the GPU, and `?model=fp32` loads the full-precision model.

### Where things are

| Path              | Content                                                                                             |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| `src/engine/`     | tracking, clip building, sign segmentation and sign animations, plain TypeScript with no components |
| `src/sections/`   | the parts of the page, from the hero to the footer                                                  |
| `src/components/` | the demo panels, the sign canvas and the shadcn/ui components                                       |
| `public/`         | the model files, the word list, the sign clips and the inference worker                             |

Every push to `main` builds and publishes the site through `.github/workflows/deploy.yml`. In the repository settings, the GitHub Pages source has to be set to "GitHub Actions".

## Credits

- [BdSLW401](https://www.kaggle.com/datasets/hasanssl/bdslw401), the Bangla Sign Language word dataset
- [MediaPipe](https://github.com/google-ai-edge/mediapipe) and [ONNX Runtime](https://onnxruntime.ai)
- Licences of the bundled libraries and the font: [THIRD-PARTY-NOTICES.txt](public/THIRD-PARTY-NOTICES.txt)

# Night Crossing

The stills, cover art and model illustrations were generated with the built-in image generation tool and encoded as local WebP assets. The custom wordmark and symbol are geometric SVG designs. The on-device demonstration is separate from the supplied sample artwork.

## Blue hour · public/night.webp

Original text-to-image generation.

A striking art-directed fine-art aerial photograph at nautical blue hour. Wide 16:9 landscape. Looking straight down at a vivid, lit saffron-orange passenger ferry motoring diagonally from lower left toward upper right, just right of frame center, filling about 31 percent of image width. Clearly defined bright orange upper deck and white bridge, warm windows, strong graphic white curling V wake flowing towards bottom left in a vast field of deeply textured rich midnight indigo and luminous Prussian blue water. Sea foam trails, detailed churning turquoise ripples, cinematic color grade, expensive fine grain analog maritime editorial photography. No land, no horizon, no sky, no typography, no text or border.

## Dawn · public/dawn.webp

Original text-to-image generation.

A breathtaking wide 16:9 cinematic still from an original arthouse travel film, looking across calm cobalt indigo sea at dawn. One vivid vermilion orange passenger ferry with cream cabin and glowing rows of portholes in profile, center, moving right with luminous wake. Long vertical orange reflections on deep dark blue rippling waves. Low dramatic layers of blue-black jagged coastal mountains rise off the horizon on both sides, fog and a narrow luminous peach-orange sunrise above the peaks. Warm highlights under deep blue clouds, rich saturated film color, luxurious tactile fine grain, orange and blue composition. Vessel length is about a third of frame, clear silhouette. No labels, text, logos, lettering, border or people close up.

## First light · public/mist.webp

Image edit based on the Blue hour still.

Use the supplied original aerial orange-ferry picture as the edit target. Keep the exact same composition, angle, exact same framing, wave path, boat size, passenger ferry, dimensions and arrangement of features. Regrade to a luminous misty pale cyan and dusty rose first light on silvery ocean. Pearlescent gold sun angled across the water from the upper left. Vivid orange ferry. Photorealistic, detailed, cinematic haze, no graphics, no text. Preserve a clear silhouette of the same boat, identical crop, landscape 16:9.

## Still waters · public/score.webp

Original text-to-image generation.

Horizontal widescreen 16:9 album art for 'Night Crossing', instrumental ambient electronica. No text or lettering at all. An extremely elegant and tactile dark abstract long exposure photograph of undulating ribbons of molten burnt orange and apricot filigree lights on inky black sunless water. Fine thin copper curving trajectories of glowing amber points like visualized audio wave frequencies billow in a broad low sine wave from left to right and sweep upwards to the right edge. Shadows of dark maroon, soft diffused warm ember glints, high contrast, sparse, sumptuous grain. The individual tiny hairline gold and red-orange strands should be crisply in focus at the center, sweeping from edge to edge, empty upper fourth and lower fifth pure near-black. Contemporary generative art with exquisite tonal detail. No signs, no logos, no icon, no typography, no waveform UI, no borders.

## Model covers · public/atlas.webp

Original text-to-image generation.

Design an original single square photographic contact sheet, edge-to-edge grid of EXACTLY TWO columns and FOUR equal height rows. Eight perfectly touching rectangular landscape images, no gaps, absolutely no letters or text or numbers. The sheet is for an art directed photography and illustration exhibition in eight moods. Each cinematic editorial image has ONE very legible hero. Row 1 left: miniature red-leaf Japanese bonsai pot against cream paper with dramatic long shadows. Row 1 right: dreamy surreal fluffy pink clouds over a blue glass desert and a tiny orange hot air balloon suspended in the sky. Row 2 left: extremely detailed close-up of an iridescent blue butterfly on a dark branch, macro photo. Row 2 right: sweeping pale seafoam wave surrounding a surfer on an orange board, aerial photo. Row 3 left: porcelain teapot and oranges still life in strong morning shadows, ochre ground. Row 3 right: stunning graphic 1970s Swiss abstract poster pure vermilion circle over geometric black stairs on warm cream paper. Row 4 left: close up photograph of black vinyl under a shiny copper tonearm, subtle warm red reflection. Row 4 right: dreamlike minimalist angular Brutalist orange house on rocky black landscape, lavender sky. Equal, perfectly aligned 2 by 4 grid. No typography, no margins or grid lines.

## Motion and score

The original animation uses a procedurally drawn vessel and a C++ renderer for water, sky, mountains, lights and reflections. The five-second 1280 × 720 file contains 120 frames at 24 fps. Its poster frame is public/poster.webp. The gallery uses public/dawn.webp as the cinematic cover. No AI model is needed to watch the loop.

The 15-second score is an original stereo composition in D major at 64 BPM with synthetic piano, pads, chimes, bass and filtered noise. The WAV is 48 kHz, 16-bit PCM. The player derives its waveform from the audio bytes.

To regenerate these two assets in a separate working copy of media-source, use Node with the sharp package, a C++17 compiler, FFmpeg with libx264 and Python with NumPy.

```sh
node ferry.cjs
c++ -std=c++17 -O3 -pthread sea.cpp -o sea
./sea 120 | ffmpeg -f rawvideo -pixel_format rgb24 -video_size 1280x720 -framerate 24 -i - -c:v libx264 -pix_fmt yuv420p -crf 19 -movflags +faststart night.mp4
python3 music.py
```


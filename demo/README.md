# OnMe demo recording

The final video is [onme-demo-final.mp4](onme-demo-final.mp4) (about 114 seconds, 1920 × 1080, H.264, silent). [onme-demo-script.md](onme-demo-script.md) describes the live actions with approximate timestamps. The browser footage in `onme-browser-recording.webm` was captured from the running application with synthetic accounts and a synthetic enrollment PDF.

To reproduce locally on macOS: install `playwright-core` outside the repository, point `PLAYWRIGHT_CORE_PATH` to its module directory, and run `node demo/record-demo.mjs`. The script creates an isolated temporary SQLite database, starts the existing server, records Chrome at 1920 × 1080 with a visible pointer, and removes its synthetic workspace. Run `python3 demo/edit-demo.py` to crop the recorder's empty bottom strip, add brief chapter labels with Pillow, and convert the recording to MP4 with `ffmpeg`. No generated application screens or voiceover are added.

Features shown: home and navigation; synthetic student registration and enrollment request; administrator approval and campus opportunity; student product request, draft and wishlist publication; supporter discovery, search, detail and pledge; saved opportunity and business application; user-reported purchase and delivery progress; notifications and student receipt confirmation.

No real passwords, personal information, student documents, payment or shipping integrations are shown.

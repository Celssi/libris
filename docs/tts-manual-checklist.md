# TTS manual verification (Libris / Kokoro)

## Setup

- Open a book in the reader; wait until the EPUB is fully visible.
- First use of **Kokoro (local)** downloads the model (can take a minute); watch the status line for load %.

## Read / listen sync

1. **Read, then listen**  
   Turn a few pages, then press **Play**. Audio should start near the current page, not from the start of the book.

2. **Listen, then read**  
   Start **Play**, let at least one chunk finish, press **Stop**. The saved position should be near the end of what was spoken; turning pages should continue from there.

3. **Navigate while TTS is on**  
   Start **Play**, then swipe/click to another page without stopping. TTS should stop automatically.

## Playback controls

4. **Pause / resume** (during playback)  
   **Pause** should pause audio; **Play** on the main control starts a new session—use **Pause** then resume behavior on the same session (pause toggles with the Pause button label—resume by pressing Pause again when shown as paused).

5. **Stop**  
   Stops playback and cancels queued synthesis.

## Engines

6. **Browser voice**  
   Switch engine to **Browser voice** and **Play**—should speak without downloading Kokoro (quality varies by OS).

7. **Kokoro unavailable**  
   If model load fails (network/CORS/WebGPU), an error appears; switch to **Browser voice** and retry.

## Long / heavy books

8. Open a long EPUB; let TTS run across a chapter boundary (pagination). It should advance to the next page when the current section’s text is exhausted.

9. After extended playback, the tab should remain responsive (chunked synthesis).

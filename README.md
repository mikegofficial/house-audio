# Interactive Downstairs Acoustic & WiiM Multi-Room Simulator

A true-scale (`1/4" = 1'-0"` → `18.0 SVG units = 1 foot`) interactive architectural acoustic propagation and room-mode simulator overlaid 1:1 on First Floor Sheet `A2.0` (`layers/first.svg`).

- **Live Viewer (GitHub Pages):** https://mikegofficial.github.io/house-audio/
- **What It Models:**
  - **5 Living Room Speaker Setups:** On-Ledge KEF (`R3` / `Q Concerto Meta`), Flush In-Wall KEF (`Ci4100QL` / `Ci3160RLM`), Slim On-Wall `KEF Q4 Meta`, Ultra-Wide `Philharmonic BMR Monitor`, and your current `HomePod / iPod HiFi` baseline.
  - **Sub-Bass Standing Waves (`28–60 Hz`):** Models your open-plan axial modes (`27 Hz`, `35 Hz`, and triple-stacked `53–57 Hz`) across **No Sub**, **Sub 1 (Floorless Fluted Bench Bay)**, and **Dual Subs (+ East Sofa Floor Outlet `LIV-SO1/SO2`)**, plus **WiiM RoomFit™ EQ** and the **+4.5 dB "Quiet Venue"** Fletcher-Munson shelf.
  - **Real-World Cooking, Dining & Hosting Presets:** Compare **Quiet Venue (68 dB)**, **Cooking w/ 60 dB Range Hood**, and **Dinner Party (78 dB)** with live **Door 108** (`12'×10'` Courtyard), **Door 109** (Screened Patio), and **Door 101** (Office) Open/Closed toggles.
  - **Multi-Zone WiiM Expansion:** Toggle optional **Kitchen/Dining Fill**, **Screened Patio & Pool Courtyard (`PAT-TV1`)**, and **Downstairs Office** (Synced Party Mode vs. Independent Spotify Family Lossless Stream) with a live WiiM node count and budget tally.

## Running Locally

```bash
python3 -m http.server 8000
```

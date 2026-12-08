# Zwift Overlay (v0.1.3)

English | [日本語](README.ja.md)

A customizable real-time HUD overlay for Zwift on Windows with built-in English / Japanese UI language switching.
Built with Electron, TypeScript, React, and Tailwind CSS, it displays Best Effort power, Normalized Power (NP), a W'bal tachometer, Mind the Gap pack time gaps, and an interactive map with full-course elevation profiles right on top of Zwift.

![Zwift Overlay In-Ride HUD](docs/images/ride_hud.jpg)

---

## Key Features

- Built-in Language Switcher (English / Japanese)
  - Switch between English and Japanese instantly from the top-right toggle in Settings (updates Settings, Edit Mode, system tray, and launch dialogs without restarting).
- Ride Best Effort Power, Normalized Power & Compact Ride Stats
  - Live ride Best Effort power for 5s, 1m, 5m, 20m, and 60m intervals plus full-ride Normalized Power (NP) and Average W/kg
  - Available both as individual widgets and as a compact Zwift-style "Ride Stats" summary widget (including NP, which Zwift's built-in Ride Stats does not show)
- W'bal Tachometer (Enabled by default)
  - Real-time anaerobic work capacity (W'bal) gauge using the Skiba differential model (Green > 50%, Yellow 20–50%, Red <= 20%)
- Group Gaps — Mind the Gap (Enabled by default)
  - Vertical timeline showing time gaps, pack size, average power, and speed of riders/groups ahead and behind you
- Interactive Map & Full-Course Elevation Profile (Enabled by default)
  - High-resolution maps for all 13 Zwift worlds and full-course elevation profiles for 386 routes
  - Shows route name with remaining distance to finish, Zwift-style color-coded grade indicator, and an optional full-course elevation profile (toggleable on/off)
  - Automatic off-route detection triggers only after manual U-turns or branch turns (plus a manual route reload button), preventing false switches during lead-ins
  - Configurable ride trail display (Full Ride / Last 5 Minutes / Last 3 Minutes / Hidden)
  - Pan by dragging, scroll/button zoom, follow-rider toggle, and heading-up rotation
- Optional Basic Metric Widgets (Disabled by default)
  - Instant Power, 3s Avg Power, W/kg, Heart Rate, Cadence, Power Zone Bar, and Lap/Interval widgets can be enabled anytime in Settings
- Flexible Layout, Custom Fonts & Multi-Display Support
  - Choose from 5 HUD font presets in Settings (Default / Modern Sans / Sport Bold / Monospace / Classic Serif)
  - Toggle widgets, adjust background opacity and font scale, drag & resize in Edit Mode
  - Fine-tune position (X/Y) and size (W/H) in 1px steps using arrow keys or Settings fields
  - Automatically handles mixed-resolution / mixed-DPI multi-monitor setups
- Automatic Zwift Launch / Close & Session Reset
  - Runs silently in the system tray and prompts (or auto-launches) when Zwift starts
  - Automatically hides when Zwift closes and resets Best Power / position between multiple rides on the same day
  - Optional setting to exit the app completely when closing the Settings window

---

## Requirements

- OS: Windows 10 / 11 (64-bit)
- Zwift Display Mode: Set Zwift to Windowed or Borderless Windowed mode
  - Exclusive fullscreen prevents Windows from rendering other app overlays on top.

---

## Installation

### Option 1: Windows Installer (Recommended)

1. Download `Zwift-Overlay-Setup-0.1.3.exe` from the Releases page.
2. Run the installer and follow the setup wizard.
3. Launch Zwift Overlay from the Start Menu or Desktop shortcut.

### Option 2: Build from Source

Requires Node.js 20+.

```powershell
git clone https://github.com/<your-username>/zwift-overlay.git
cd zwift-overlay
npm install
npm run dev
```

To build the production bundle and Windows installer:

```powershell
npm run dist
```

---

## How to Use

### 1. Check Zwift Display Mode
In Zwift settings, make sure Screen Mode is set to Windowed or Borderless Windowed.

### 2. Configure Live Telemetry
Right-click the Zwift Overlay icon in the Windows system tray and choose Open Settings (or press `Ctrl+Alt+S`), then open the Data Source / Ride section:

- Zwift Live Telemetry (Relay API / Zero Latency)
  - Enter the email and password of a free secondary (monitor) Zwift account (no paid subscription is required; using your main riding account may trigger Zwift's single-login disconnect).
  - Leave Target Player ID blank to auto-detect your main account ID from Zwift's local `Log.txt`, or enter it manually.
  - Click Connect.

### 3. Set Athlete Profile
In the Athlete section, enter your FTP (W), Weight (kg), and W' anaerobic capacity (J, default 20,000 J).

### 4. Customize Widgets & Layout
1. Toggle any widget on/off in the Widgets section.
2. Under Interactive Map, choose your preferred Map Trail mode (Full Ride / Last 5 Minutes / Last 3 Minutes / Hidden).
3. Click Edit Layout (or press `Ctrl+Alt+E`) to drag and resize widgets directly on screen.
   - Use Arrow keys for 1px position nudges (`Shift` + Arrow for 10px, `Alt` + Arrow for 1px resize).
   - Press `Esc` or `Ctrl+Alt+E` to return to Locked (click-through) mode.

### 5. Default Global Shortcuts

| Action | Shortcut |
| :--- | :--- |
| Toggle Lock / Edit Mode | `Ctrl + Alt + E` |
| Mark Lap | `Ctrl + Alt + L` |
| Open Settings | `Ctrl + Alt + S` |

All shortcuts can be customized in Settings.

---

## Disclaimer & License

- This project is unofficial open-source software and is not affiliated with Zwift, Inc.
- License: [MIT License](LICENSE)

# 📝 SnipText Pro Workspace

A fast, lightweight, and distraction-free tabbed text and code editor available as both a **Windows/Cross-Platform Desktop App** (Python + Tkinter, zero third-party dependencies) and a **Browser-Based Web App** (HTML, CSS, JavaScript).

---

## 🌟 Key Features

*   **🗂️ Tabbed Workspace Canvas**: Open, switch between, and edit multiple files concurrently in a clean tabbed interface.
*   **📁 Workspace Explorer Sidebar**: Browse and open files directly from your active folder. Runtime scripts and binary/system items are filtered automatically.
*   **🌓 Dual Themes (Light & Dark)**: Switch seamlessly between:
    *   *Light Theme*: Crisp white canvas with blue accents.
    *   *Dark Theme*: Deep dark canvas with emerald-green accents.
*   **💾 Auto-Save Engine**: Automatically saves modified files every **300 seconds (5 minutes)** in the background (and saves drafts locally in the web version).
*   **🐍 Python Syntax Highlighting**: Real-time keyword highlighting for Python code (plus strings, comments, numbers, built-ins, and definitions in the web app).
*   **🔍 Interactive Find Tool**: Search and highlight all matching occurrences in the active document.
*   **🕒 Time & Date Stamp**: Insert the current timestamp (`YYYY-MM-DD HH:MM:SS`) at the cursor position with one click.
*   **📍 Precision Status Bar**: Live caret tracking (`Line X, Column Y`) at the bottom of the editor.
*   **🖱️ Context Menu & Shortcuts**: Right-click menu for Cut, Copy, Paste, and Find (plus `Alt+N`, `Alt+O`, `Alt+S`, and `Alt+F` shortcuts in the web app).
*   **🛡️ Safe Tab Closing**: Prompts you to save changes before closing a modified tab, and cancels closing if you cancel the save dialog.

---

## ⬇️ How to Download & Use

### Option 1: Download the Windows App (`.exe` — No Python Required)
1. Go to the **Releases** page of this repository:
   `https://github.com/Hussain-45/SnipTextPro_App/releases`
2. Download the latest `SnipTextPro.exe` asset.
3. Double-click `SnipTextPro.exe` to launch immediately.

> *Note*: If Windows SmartScreen displays a prompt for an unsigned app, click **More info → Run anyway** (only if you trust the download from this repository).

### Option 2: Run the Desktop App from Source
Requires **Python 3.x** (no external packages needed).

1. Clone the repository:
   ```bash
   git clone https://github.com/Hussain-45/SnipTextPro_App.git
   cd SnipTextPro_App
   ```
2. Run the app:
   ```bash
   python SnipText_Pro.py
   ```
   *(On Linux, install Tkinter if missing: `sudo apt-get install python3-tk`)*

### Option 3: Use the Web App (No Install)
Open `index.html` in any modern web browser (Chrome, Edge, Firefox, Safari) to use the browser version with a built-in virtual workspace or local folder access.

---

## 📦 Building the Standalone `.exe` (Windows)

If you want to compile `SnipTextPro.exe` yourself using the included PyInstaller spec file (`SnipTextPro.spec`):

1. Install PyInstaller:
   ```bash
   pip install pyinstaller
   ```
2. Build the executable:
   ```bash
   pyinstaller SnipTextPro.spec
   ```
3. Find the compiled app at `dist/SnipTextPro.exe`.

---

## 🛠️ Technical Architecture

| Version | Stack | Entry Point |
| :--- | :--- | :--- |
| **Desktop App** | Python 3, Tkinter, `ttk`, `keyword`, `datetime` | `SnipText_Pro.py` |
| **Web App** | HTML5, CSS3, Vanilla JavaScript | `index.html`, `styles.css`, `app.js` |
| **Packaging** | PyInstaller (`SnipTextPro.spec`) + `icon.ico` | `dist/SnipTextPro.exe` |

---

## ⚙️ Theme Palette Specifications

| Token | Light Mode | Dark Mode | Description |
| :--- | :--- | :--- | :--- |
| **Workspace Base** | `#f0f0f0` | `#202020` | Frame layout background |
| **Widget Canvas** | `#ffffff` | `#111111` | Text editing area background |
| **Borders** | `#dcdcdc` | `#333333` | Panel outline borders |
| **Main Text** | `#000000` | `#e0e0e0` | Editor content text |
| **Muted Text** | `#555555` | `#888888` | Status bar & labels |
| **Accent** | `#007acc` | `#107c41` | Search & focus highlight |
| **Caret** | `#000000` | `#ffffff` | Cursor color |
| **Syntax Keyword** | `#0000ff` | `#569cd6` | Python keywords |

---

## 🎹 Controls & Navigation

*   **Open Workspace Folder**: Click `📁 Open Workspace Folder` in the sidebar.
*   **Open a File**: Double-click any file in the sidebar, or click `📂 Open File`.
*   **Close a Tab**: Double-click the tab header (desktop) or click `×` (web).
*   **Right-Click Menu**: Quick access to Cut, Copy, Paste, and Find inside the editor.
*   **Find & Highlight**: Click `🔍 Find`, enter a query, and click **Find All**.
*   **Toggle Theme**: Click `🌓 Theme` in the top-right corner.

---

## 📄 Project Files

*   `SnipText_Pro.py` — Desktop application source code
*   `SnipTextPro.spec` — PyInstaller build configuration
*   `icon.ico` — Application icon
*   `index.html`, `styles.css`, `app.js` — Web application files
*   `sniptext_pro_full_test.mp4` — Automated feature test recording
*   `README.md` — Project documentation

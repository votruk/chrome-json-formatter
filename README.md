# JSON Prettifier & Formatter Chrome Extension

A lightweight, dark-themed Chrome extension that automatically detects and formats JSON responses in your browser. It features collapsible nodes, custom indentation levels, syntax highlighting, and smart copy functionality.

![JSON Prettifier Preview](https://via.placeholder.com/800x400?text=JSON+Prettifier+Preview)

## Features

*   **Automatic Detection**: Automatically identifies and formats valid JSON content on any page.
*   **Syntax Highlighting**: Color-coded output for keys, strings, numbers, booleans, and null values for better readability.
*   **Interactive Collapsing**: 
    *   Easily navigate large JSON files by collapsing or expanding objects and arrays.
    *   **Content Statistics**: When an object or array is collapsed, a summary appears next to it (e.g., `// 12 keys` or `// 5 items`), allowing you to see the size of the data structure at a glance.
*   **View Modes**: Toggle between the prettified view and the raw text view.
*   **Smart Copy**: 
    *   **Trims Excessive Indentation**: When you select and copy a deeply nested block of code (e.g., an object nested 6 levels deep), the extension automatically removes the extra left padding. The copied text will start fresh at the beginning of the line while preserving its internal relative indentation, making it perfect for pasting directly into your code editor.
*   **Custom Indentation**: Adjust indentation levels (1x, 2x, 4x) to suit your preference.
*   **Dark Theme**: Easy-on-the-eyes dark mode interface.

## Installation

Since this extension is in a public repository, you can install it as an "unpacked" extension in Chrome.

1.  **Clone or Download** this repository to your local machine.
    ```bash
    git clone https://github.com/yourusername/chrome-json-formatter.git
    ```
2.  Open Google Chrome and navigate to `chrome://extensions`.
3.  Enable **Developer mode** by toggling the switch in the top-right corner.
4.  Click the **Load unpacked** button in the top-left corner.
5.  Select the directory where you cloned/downloaded this project (the folder containing `manifest.json`).
6.  The extension is now installed and active!

## Usage

1.  Navigate to any URL that returns a raw JSON response (e.g., an API endpoint).
2.  The extension will automatically format the JSON.
3.  Use the **Toolbar** at the top to:
    *   **Prettify/Raw**: Switch between the formatted and raw text views.
    *   **Copy**: Copy the JSON content to your clipboard.
    *   **1x/2x/4x**: Cycle through indentation widths.
    *   **Expand All / Collapse All**: Open or close all nested objects and arrays.
4.  **Navigation**: Click on the arrows (`▼`/`▶`) or the `...` placeholders to toggle individual nodes.
    *   **Collapsed Statistics**: Look for the gray text (e.g., `// 4 items`) next to collapsed brackets to quickly gauge the size of the hidden content.
5.  **Copying**: Simply select any part of the text you want.
    *   If you select a nested object, don't worry about the large whitespace gap on the left. The extension detects this and trims the indentation so your clipboard contains clean, valid JSON code.


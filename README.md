# QR Link Scanner

_You are browsing on your computer and comes across a web page showing an image of a QR link[^1] that isn't hyperlinked. You want to open it on your computer, so now you have to pull out your phone camera to scan it, copy the weblink and send it from your phone to your computer. Then finally you can see on your computer. Hate it, don't cha?_

QR Link Scanner is a Chrome extension that lets you scan QR links from images on web pages and quickly open or copy the weblink.

[^1]: QR code pointing to a weblink

## Features

- **Context Menu Integration:**  
  Right-click any image and choose:
  - `Open QR link in new tab`
  - `Open QR link in new window`
  - `Open QR link in private window`
  - `Copy link address`

- **Automatic QR Detection:**  
  The extension fetches the image, decodes the QR code, and performs the selected action if the QR contains a valid link.

- **Supports Raster Images:**  
  Works with JPEG and PNG images. SVG (vector) images are currently not supported.

## Installation

1. Clone or download this repository.
2. Load the extension in Chrome:
   - Go to `chrome://extensions`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the project folder

## Limitations

- Only works with raster images (eg, `.jpg`, `.png`).
- SVG (vector) images are not supported.
- Clipboard copy requires the tab to be focused.

## Development

- QR decoding is powered by [jsQR](https://github.com/cozmo/jsQR).
- Context menus are created in `background.js`.
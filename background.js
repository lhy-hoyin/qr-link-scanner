import jsQR from './jsQR.mjs';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "QrLinkOpenNewTab",
    title: "Open QR link in new tab",
    contexts: ["image"]
  });

  chrome.contextMenus.create({
    id: "QrLinkOpenNewWindow",
    title: "Open QR link in new window",
    contexts: ["image"]
  });

  chrome.contextMenus.create({
    id: "QrLinkOpenPrivateWindow",
    title: "Open QR link in private window",
    contexts: ["image"]
  });

  chrome.contextMenus.create({
    id: "QrLinkCopyAddress",
    title: "Copy link address",
    contexts: ["image"]
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId.startsWith('QrLink')) {
    const imageUrl = info.srcUrl;

    // Fetch image
    const response = await fetch(imageUrl);
    const blob = await response.blob(); // cannot decode 'image/svg+xml'
    console.log(blob.type)

    if (blob.type === 'image/svg+xml') {
      showAlert(tab, "Sorry, vector image (SVG) not supported currently.");
      return;

      //const code = await decodeVectorImage(tab, imageUrl);
      // ...
      //return;
    }

    const code = await decodeRasterImage(blob);

    // Open if QR code is a web-link
    if (!code)
      showAlert(tab, 'QR code not found.')
    else if (!code.data.startsWith("http")) {
      showAlert(tab, 'QR code is not a link.')
    } else {
      switch(info.menuItemId) {
        case "QrLinkOpenNewTab":
          chrome.tabs.create({ url: code.data });
          break;
        case "QrLinkOpenNewWindow":
          chrome.windows.create({ url: code.data });
          break;
        case "QrLinkOpenPrivateWindow":
          chrome.windows.create({ url: code.data, incognito: true });
          break;
        case "QrLinkCopyAddress":
          copyTextToClipboard(tab, code.data);
          break;
      }
    }
  }
});

// image/png
async function decodeRasterImage(blob) {
  // Draw to canvas
  const bitmap = await createImageBitmap(blob);
  const offscreenCanvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = offscreenCanvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0);
  const imageData = ctx.getImageData(0, 0, offscreenCanvas.width, offscreenCanvas.height);

  // Decode with jsQR
  return jsQR(imageData.data, imageData.width, imageData.height);
};

// is there a JS library to convert vector image to raster image?
// Sample SVG image: https://www.the-qrcode-generator.com/
async function decodeVectorImage(tab, imageUrl) {
  const response = await fetch(imageUrl);
  const svgText = await response.text();

  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    args: [svgText],
    func: async (svgText) => {
      const img = document.createElement('img');
      img.src = 'data:image/svg+xml;base64,' + btoa(encodeURIComponent(svgText));
      await img.decode();

      // Draw to canvas
      const bitmap = await createImageBitmap(img);
      const offscreenCanvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = offscreenCanvas.getContext("2d");
      ctx.drawImage(bitmap, 0, 0);
      const imageData = ctx.getImageData(0, 0, offscreenCanvas.width, offscreenCanvas.height);

      return {
        data: Array.from(imageData.data),
        width: imageData.width,
        height: imageData.height
      };
    }
  });

  // Convert back to Uint8ClampedArray
  const imageData = {
    data: new Uint8ClampedArray(result.data),
    width: result.width,
    height: result.height
  }

  console.log('vector', result, imageData)

  // Decode with jsQR
  const output = jsQR(imageData.data, imageData.width, imageData.height);
  console.log('decoded', output)
  return output;
};

function showAlert(tab, message) {
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    args: [message],
    func: (msg) => { alert(msg); }
  });
};

function copyTextToClipboard(tab, text) {
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    args: [text],
    func: (text) => {
      navigator.clipboard.writeText(text)
        .catch((err) => console.error("CopyToClipboard failed", err));
    }
  });
};
import jsQR from './jsQR.mjs';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "OpenQrLinkNewTab",
    title: "Open QR link in new tab",
    contexts: ["image"]
  });

  chrome.contextMenus.create({
    id: "OpenQrLinkNewWindow",
    title: "Open QR link in new window",
    contexts: ["image"]
  });

  chrome.contextMenus.create({
    id: "OpenQrLinkPrivateWindow",
    title: "Open QR link in private window",
    contexts: ["image"]
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId.startsWith('OpenQrLink')) {
    const imageUrl = info.srcUrl;

    // Fetch image
    const response = await fetch(imageUrl);
    const blob = await response.blob(); // cannot decode 'image/svg+xml'
    console.log(blob.type)

    if (blob.type === 'image/svg+xml') {
      showAlert(tab, "Sorry, vector image (SVG) not supported currently.");
      return;
    }

    const code = (blob.type === 'image/svg+xml')
                  ? await decodeVectorImage(imageUrl)
                  : await decodeRasterImage(blob);

    // Open if QR code is a web-link
    if (!code)
      showAlert(tab, 'QR code not found.')
    else if (!code.data.startsWith("http")) {
      showAlert(tab, 'QR code is not a link.')
    } else {
      switch(info.menuItemId) {
        case "OpenQrLinkNewTab":
          chrome.tabs.create({ url: code.data });
          break;
        case "OpenQrLinkNewWindow":
          chrome.windows.create({ url: code.data });
          break;
        case "OpenQrLinkPrivateWindow":
          chrome.windows.create({ url: code.data, incognito: true });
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
}

// is there a JS library to convert vector image to raster image?

async function decodeVectorImage(imageUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;

    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      resolve(jsQR(imageData.data, imageData.width, imageData.height));
    };

    img.onerror = () => reject("Image load failed");
  });
}

function showAlert(tab, message) {
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    args: [message],
    func: (msg) => { alert(msg); }
  });
};
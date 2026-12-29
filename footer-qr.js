(function () {
  "use strict";

  const destinationUrl =
    window.SHAHI_MEVA_QR_DESTINATION || "https://demowebsite.isellonline.in";
  const brandName = window.SHAHI_MEVA_QR_BRAND_NAME || "Website";

  function deriveDisplayDomain(url) {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./i, "");
  }

  function makeQr(container, size) {
    container.replaceChildren();
    if (typeof window.QRCode !== "function") return null;
    return new window.QRCode(container, {
      text: destinationUrl,
      width: size,
      height: size,
      correctLevel: window.QRCode.CorrectLevel.H,
      colorDark: "#000000",
      colorLight: "#ffffff",
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }

    return new Promise((resolve, reject) => {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      textarea.remove();
      copied ? resolve() : reject(new Error("Clipboard copy failed"));
    });
  }

  function openModal(modal, trigger) {
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("footer-qr-modal-open");
    document.body.style.overflow = "hidden";
    trigger.dataset.footerQrReturnFocus = "true";
    modal.querySelector(".footer-qr-close")?.focus();
  }

  function closeModal(modal) {
    const trigger = document.querySelector("[data-footer-qr-trigger][data-footer-qr-return-focus='true']");
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("footer-qr-modal-open");
    document.body.style.overflow = "";
    if (trigger) {
      trigger.removeAttribute("data-footer-qr-return-focus");
      trigger.focus();
    }
  }

  async function downloadPrintQr(domain) {
    const button = document.querySelector(".footer-qr-download");
    if (button) {
      button.disabled = true;
      button.textContent = "Preparing...";
    }

    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1600;
      canvas.height = 2000;
      const context = canvas.getContext("2d");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);

      const source = document.createElement("div");
      source.style.position = "fixed";
      source.style.left = "-10000px";
      document.body.appendChild(source);
      makeQr(source, 1280);

      const sourceCanvas = source.querySelector("canvas");
      let sourceImage = sourceCanvas;
      if (!sourceImage) {
        await new Promise((resolve, reject) => {
          const image = source.querySelector("img");
          if (!image) {
            reject(new Error("QR image could not be generated"));
            return;
          }
          if (image.complete) resolve();
          else {
            image.onload = resolve;
            image.onerror = reject;
          }
        });
        sourceImage = source.querySelector("img");
      }

      const qrSize = 1280;
      context.fillStyle = "#214532";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "700 74px Arial, sans-serif";
      const heading = "Visit us online";
      context.textAlign = "center";
      context.fillText(heading, 800, 170);

      context.drawImage(sourceImage, 160, 300, qrSize, qrSize);
      context.fillStyle = "#214532";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "700 68px Arial, sans-serif";
      context.fillText(domain, 800, 1710);

      const link = document.createElement("a");
      const safeBrand = brandName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "website";
      link.download = `${safeBrand}-qr-code.png`;
      link.style.display = "none";
      document.body.appendChild(link);
      canvas.toBlob((blob) => {
        if (!blob) {
          link.remove();
          return;
        }
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.click();
        setTimeout(() => {
          URL.revokeObjectURL(url);
          link.remove();
        }, 1000);
      }, "image/png");
      source.remove();
    } catch (error) {
      console.error("QR print download failed:", error);
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = "Download QR Code";
      }
    }
  }

  function init() {
    document.querySelectorAll("[aria-label='YouTube']").forEach((link) => {
      link.hidden = true;
    });

    if (document.querySelector(".footer-qr-overlay")) return;

    const displayDomain = deriveDisplayDomain(destinationUrl);
    const overlay = document.createElement("div");
    overlay.className = "footer-qr-overlay";
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = `
      <section class="footer-qr-modal" role="dialog" aria-modal="true" aria-labelledby="footer-qr-title">
        <button type="button" class="footer-qr-close" aria-label="Close QR code dialog">
          <span aria-hidden="true">×</span>
        </button>
        <h2 id="footer-qr-title">Visit us online</h2>
        <div class="footer-qr-code" aria-label="QR code for ${destinationUrl}"></div>
        <button type="button" class="footer-qr-domain" aria-label="Copy website URL">
          <span class="footer-qr-domain-text">${displayDomain}</span>
        </button>
        <button type="button" class="footer-qr-download">Download QR Code</button>
      </section>
    `;
    document.body.appendChild(overlay);

    const modal = overlay.querySelector(".footer-qr-modal");
    const closeButton = overlay.querySelector(".footer-qr-close");
    const domainButton = overlay.querySelector(".footer-qr-domain");
    const domainText = overlay.querySelector(".footer-qr-domain-text");
    const downloadButton = overlay.querySelector(".footer-qr-download");
    let copyTimer;

    makeQr(overlay.querySelector(".footer-qr-code"), 300);

    closeButton.addEventListener("click", () => closeModal(overlay));
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) closeModal(overlay);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && overlay.hidden === false) closeModal(overlay);
    });

    domainButton.addEventListener("click", async () => {
      clearTimeout(copyTimer);
      try {
        await copyText(destinationUrl);
        domainText.innerHTML =
          '<span class="footer-qr-copied-check" aria-hidden="true">✓</span> Link copied';
        domainButton.setAttribute("aria-label", "Website URL copied");
        copyTimer = setTimeout(() => {
          domainText.textContent = displayDomain;
          domainButton.setAttribute("aria-label", "Copy website URL");
        }, 2000);
      } catch (_error) {
        domainText.textContent = displayDomain;
      }
    });

    downloadButton.addEventListener("click", () => downloadPrintQr(displayDomain));

    document.querySelectorAll("[data-footer-qr-trigger]").forEach((trigger) => {
      trigger.addEventListener("click", () => openModal(overlay, trigger));
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

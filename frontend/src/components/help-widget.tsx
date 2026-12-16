"use client";

import Script from "next/script";

const OPENWIDGET_ORGANIZATION_ID = "a6db8e09-40be-48bc-b8e2-fa5d998068e2";

const openWidgetSetup = `
window.__ow = window.__ow || {};
window.__ow.organizationId = "${OPENWIDGET_ORGANIZATION_ID}";
window.OpenWidget = window.OpenWidget || {
  _q: [],
  _h: null,
  _v: "2.0",
  call: function () {
    var queuedCall = ["call", Array.prototype.slice.call(arguments)];
    if (window.OpenWidget._h) {
      window.OpenWidget._h.apply(null, queuedCall);
    } else {
      window.OpenWidget._q.push(queuedCall);
    }
  },
};`;

declare global {
  interface Window {
    OpenWidget?: { call: (method: "maximize") => void };
  }
}

export function HelpWidget() {
  return (
    <>
      <Script id="openwidget-setup" strategy="lazyOnload">
        {openWidgetSetup}
      </Script>
      <Script src="https://cdn.openwidget.com/openwidget.js" strategy="lazyOnload" />
    </>
  );
}

export function ChatButton({ className }: { className: string }) {
  function openChat() {
    window.OpenWidget?.call("maximize");
  }

  return (
    <button type="button" onClick={openChat} className={className}>
      <span className="link-line">Czat</span>
    </button>
  );
}

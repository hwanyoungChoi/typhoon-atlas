"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";

const publisher = "ca-pub-3565526302288172";
const slot = "9515514353";

export function ArchiveAd() {
  const initialized = useRef(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || initialized.current) return;
    initialized.current = true;
    try {
      const ads = window as Window & { adsbygoogle?: object[] };
      (ads.adsbygoogle = ads.adsbygoogle || []).push({});
    } catch {
      // Ad blockers or unavailable ad inventory must not interrupt the page.
    }
  }, []);

  return (
    <aside className="archive-ad" aria-label="광고">
      <span className="archive-ad-label">광고</span>
      {process.env.NODE_ENV === "production" ? (
        <>
          <Script
            id="typhoon-adsense"
            async
            crossOrigin="anonymous"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisher}`}
            strategy="afterInteractive"
          />
          <ins
            className="adsbygoogle"
            style={{ display: "block" }}
            data-ad-client={publisher}
            data-ad-slot={slot}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </>
      ) : (
        <span className="archive-ad-preview">개발 환경에서는 광고를 요청하지 않습니다.</span>
      )}
    </aside>
  );
}

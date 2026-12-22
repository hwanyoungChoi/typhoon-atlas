"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";

const publisher = "ca-pub-3565526302288172";
const slots = { archive: "9515514353", map: "3231654527" };

export function DisplayAd({ placement = "archive" }: { placement?: keyof typeof slots }) {
  const slot = slots[placement];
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
  }, [slot]);

  return (
    <aside className={`archive-ad ${placement === "map" ? "map-ad" : ""}`} aria-label="광고">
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
            data-ad-format={placement === "map" ? "horizontal" : "auto"}
            data-full-width-responsive="true"
          />
        </>
      ) : (
        <span className="archive-ad-preview">개발 환경에서는 광고를 요청하지 않습니다.</span>
      )}
    </aside>
  );
}

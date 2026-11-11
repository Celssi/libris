/**
 * iOS “Add to Home Screen” startup images (splash while the PWA boots).
 * Assets live in /public/splash/ — regenerate from assets/brand/hedgehog.svg if branding changes.
 */
export function SplashScreenLinks() {
  return (
    <>
      {/* iPhone 12 / 13 / 14 — 390×844 @3x */}
      <link
        rel="apple-touch-startup-image"
        href="/splash/portrait-1170.png"
        media="(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3)"
      />
      {/* iPhone 12 Pro Max / 13 Pro Max / 14 Plus — 428×926 @3x */}
      <link
        rel="apple-touch-startup-image"
        href="/splash/portrait-1284.png"
        media="(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3)"
      />
      {/* iPhone 14 Pro Max / 15 Plus — 430×932 @3x */}
      <link
        rel="apple-touch-startup-image"
        href="/splash/portrait-1290.png"
        media="(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)"
      />
      {/* iPhone SE / 8 / mini-class — 375×667 @2x */}
      <link
        rel="apple-touch-startup-image"
        href="/splash/portrait-750.png"
        media="(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2)"
      />
      {/* iPad Pro 11" portrait — 834×1194 @2x */}
      <link
        rel="apple-touch-startup-image"
        href="/splash/ipad-1668.png"
        media="(device-width: 834px) and (device-height: 1194px) and (-webkit-device-pixel-ratio: 2)"
      />
      {/* iPad Pro 12.9" portrait — 1024×1366 @2x */}
      <link
        rel="apple-touch-startup-image"
        href="/splash/ipad-2048.png"
        media="(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2)"
      />
    </>
  );
}

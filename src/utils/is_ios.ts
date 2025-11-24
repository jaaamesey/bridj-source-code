export function isIOSApp() {
  return localStorage.getItem("is-ios-app") === "true";
}

export function isIOS() {
  const ua = navigator.userAgent;
  return !!ua.match(/iPad/i) || !!ua.match(/iPhone/i);
}

export function isShittyEmbeddedIOSBrowser() {
  const userAgent = window.navigator.userAgent.toLowerCase(),
    safari = /safari/.test(userAgent),
    ios = /iphone|ipod|ipad/.test(userAgent);
  if (ios && !safari && !isIOSApp()) {
    return true;
  }
  return false;
}

export function getWebmasterVerification() {
  const google = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION_TOKEN || "";
  const googleFile = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION_FILE || "";
  const bing = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION_TOKEN || "";
  const yandex = process.env.NEXT_PUBLIC_YANDEX_VERIFICATION || process.env.NEXT_PUBLIC_YANDEX_SITE_VERIFICATION || "";
  const yandexFile = process.env.NEXT_PUBLIC_YANDEX_VERIFICATION_FILE || "";
  const baidu = process.env.NEXT_PUBLIC_BAIDU_SITE_VERIFICATION || "";
  const pinterest = process.env.NEXT_PUBLIC_PINTEREST_DOMAIN_VERIFY || "";

  return {
    google,
    googleFile,
    bing,
    yandex,
    yandexFile,
    baidu,
    pinterest,
    configured: {
      google: Boolean(google || googleFile),
      bing: Boolean(bing),
      yandex: Boolean(yandex || yandexFile),
      baidu: Boolean(baidu),
      pinterest: Boolean(pinterest),
    },
  };
}

export function getVerificationFiles() {
  const config = getWebmasterVerification();
  const files = [];

  if (config.googleFile) {
    files.push({
      name: config.googleFile,
      contentType: "text/html; charset=utf-8",
      body: `google-site-verification: ${config.googleFile}`,
    });
  }

  if (config.bing) {
    files.push({
      name: "BingSiteAuth.xml",
      contentType: "application/xml; charset=utf-8",
      body: `<?xml version="1.0"?><users><user>${config.bing}</user></users>`,
    });
  }

  if (config.yandexFile) {
    files.push({
      name: config.yandexFile,
      contentType: "text/html; charset=utf-8",
      body: `<html><head><meta http-equiv="Content-Type" content="text/html; charset=UTF-8"></head><body>Verification: ${config.yandex}</body></html>`,
    });
  }

  return files;
}

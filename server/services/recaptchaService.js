const https = require("https");

const RECAPTCHA_SECRET = process.env.RECAPTCHA_SECRET_KEY;

exports.verifyRecaptcha = async (token) => {
  if (!RECAPTCHA_SECRET) return true;
  if (!token) return false;

  return new Promise((resolve, reject) => {
    const data = `secret=${RECAPTCHA_SECRET}&response=${token}`;
    const req = https.request(
      {
        hostname: "www.google.com",
        path: "/recaptcha/api/siteverify",
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Content-Length": Buffer.byteLength(data),
        },
      },
      (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          try {
            const result = JSON.parse(body);
            resolve(result.success);
          } catch {
            resolve(false);
          }
        });
      }
    );
    req.on("error", () => resolve(false));
    req.write(data);
    req.end();
  });
};

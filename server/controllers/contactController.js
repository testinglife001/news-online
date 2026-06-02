const { sendMail } = require("../services/emailService");
const { verifyRecaptcha } = require("../services/recaptchaService");

exports.submit = async (req, res) => {
  try {
    const { name, email, subject, message, recaptchaToken } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    if (recaptchaToken) {
      const valid = await verifyRecaptcha(recaptchaToken);
      if (!valid) return res.status(400).json({ success: false, message: "reCAPTCHA verification failed" });
    }

    const result = await sendMail({
      to: process.env.CONTACT_EMAIL || process.env.SMTP_USER || "contact@example.com",
      subject: `Contact Form: ${subject}`,
      html: `<p><strong>Name:</strong> ${name}</p>
<p><strong>Email:</strong> ${email}</p>
<p><strong>Subject:</strong> ${subject}</p>
<p><strong>Message:</strong></p>
<p>${message}</p>`,
    });

    res.json({
      success: true,
      message: "Message sent successfully",
      emailSent: result.sent,
    });
  } catch (error) {
    console.error("Contact submit error:", error);
    res.status(500).json({ success: false, message: "Failed to send message" });
  }
};

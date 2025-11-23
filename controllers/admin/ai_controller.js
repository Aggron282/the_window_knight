const dotenv = require("dotenv");
dotenv.config();

const OpenAI = require("openai");
const nodemailer = require("nodemailer");
const Prospect = require("../../models/prospects.js");
const EmailTemplate = require("../../models/email_template.js");

// ---------------------------------------------------------
// OPENAI CLIENT INITIALIZATION
// ---------------------------------------------------------
let openai = null;
if (process.env.OPENAI_KEY && process.env.OPENAI_KEY.trim() !== "") {
  try {
    openai = new OpenAI({ apiKey: process.env.OPENAI_KEY });
    console.log("✅ OpenAI client initialized.");
  } catch (err) {
    console.warn("⚠️ Failed to initialize OpenAI:", err.message);
  }
} else {
  console.warn("⚠️ OPENAI_KEY missing — AI features disabled.");
}

// ---------------------------------------------------------
// BLOG GENERATOR (unchanged)
// ---------------------------------------------------------
const AIGenerateBlog = async (req, res) => {
  const { prompt, existing } = req.body;

  if (!openai) {
    return res.json({
      success: false,
      message: "AI unavailable — please configure OPENAI_KEY.",
    });
  }

  const systemPrompt = `
You're an expert copywriter for a window cleaning company. Given a title, subtitle, and prompt, generate blog HTML using clean semantic tags like <h1>, <p>, <ul>, <li>, <blockquote>, <img>, etc. DO NOT include <style> or CSS. Styling will be handled globally by blog.css.
Important Note: Do not make any img or video elements, in the article element i need a 500 words for the blog
Output format:
Title: ...
Subtitle: ...
HTML:
<article>...</article>
`.trim();

  try {
    const chatResponse = await openai.chat.completions.create({
      model: "gpt-4.1",
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Prompt: ${prompt}\nTitle: ${existing.title}\nSubtitle: ${existing.subtitle}\nCurrent Body: ${existing.body}`,
        },
      ],
    });

    const content = chatResponse.choices[0].message.content;

    const title = content.match(/Title:\s*(.+)/i)?.[1]?.trim() || existing.title;
    const subtitle =
      content.match(/Subtitle:\s*(.+)/i)?.[1]?.trim() || existing.subtitle;
    const html =
      content.match(/HTML:\s*([\s\S]+)/i)?.[1]?.trim() || existing.body;

    return res.json({
      success: true,
      title,
      subtitle,
      body: html,
    });
  } catch (err) {
    console.error("AI Blog Generation Error:", err);
    return res.status(500).json({ success: false, message: "AI failed" });
  }
};

// ---------------------------------------------------------
// AI EMAIL GENERATOR + SENDER (FULLY FIXED)
// ---------------------------------------------------------
const AIGenerateAndSendEmails = async (req, res) => {
  const { templateId, prospectIds } = req.body;

  if (!Array.isArray(prospectIds) || prospectIds.length === 0) {
    return res.status(400).json({
      success: false,
      message: "No prospect IDs provided.",
    });
  }

  const template = await EmailTemplate.findOne({ _id: templateId });
  if (!template) {
    return res.status(404).json({
      success: false,
      message: "Email template not found.",
    });
  }

  const { subject, body } = template;

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.SMTP_EMAIL,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  const prospects = await Prospect.find({ _id: { $in: prospectIds } });
  let results = [];

  for (const prospect of prospects) {
    try {
      let htmlEmail = "";

      if (openai) {
        // --------------------------------------------------
        // AI EMAIL GENERATION (FULLY FIXED)
        // --------------------------------------------------
        const chatResponse = await openai.chat.completions.create({
          model: "gpt-4.1",
          messages: [
            {
              role: "system",
              content: `
                You are an expert cold-email copywriter for The Window Knight.
                Rewrite the user's provided email template into a fully personalized,
                professional outreach email in clean HTML. DO NOT repeat the original text.
                Rewrite it completely. Keep it short and friendly. no emdashes. get rid of the weird bug where it shows the text html at the top, no - or emdashes at all.
                Always include this signature block:

                Best,
                Marco Khodr MacEwen
                Owner – The Window Knight
                480-822-0511
                marco@thewindowknight.com
              `.trim(),
            },
            {
              role: "user",
              content: `
                Prospect Name: ${prospect.name}
                Business Type: ${prospect.businessType || "Unknown"}
                You are an expert cold-email copywriter for The Window Knight.
                Rewrite the user's provided email template into a fully personalized,
                professional outreach email in clean HTML. DO NOT repeat the original text.
                Rewrite it completely. Keep it short and friendly. no emdashes. get rid of the weird bug where it shows the text html at the top, no - or emdashes at all.
                Always include this signature block:

                Best,
                Marco Khodr MacEwen
                Owner – The Window Knight
                480-822-0511
                marco@thewindowknight.com
                "${body}"
              `.trim(),
            },
          ],
        });

        htmlEmail = chatResponse.choices[0].message.content;
      } else {
        // FALLBACK (no AI)
        htmlEmail = `
          <p>Hi ${prospect.name || "there"},</p>
          <p>This is Marco from The Window Knight. Just wanted to follow up and see if you need any window cleaning help. We clean many storefronts near you and would be happy to stop by for a quote.</p>

          <p>Best,<br>
          Marco Khodr MacEwen<br>
          Owner – The Window Knight<br>
          480-822-0511<br>
          marco@thewindowknight.com</p>
        `;
      }

      // --------------------------------------------------
      // SEND EMAIL
      // --------------------------------------------------
      await transporter.sendMail({
        from: `"The Window Knight" <${process.env.SMTP_EMAIL}>`,
        to: prospect.email,
        subject: subject || "A Quick Hello from The Window Knight",
        html: htmlEmail,
      });

      results.push({
        id: prospect._id,
        email: prospect.email,
        name: prospect.name,
        status: "sent",
      });
    } catch (err) {
      console.error(`Error sending to ${prospect.email}:`, err.message);
      results.push({
        id: prospect._id,
        email: prospect.email,
        name: prospect.name,
        status: "failed",
        error: err.message,
      });
    }
  }

  return res.json({ success: true, results });
};

// ---------------------------------------------------------
module.exports = {
  AIGenerateBlog,
  AIGenerateAndSendEmails,
};

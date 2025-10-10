const dotenv = require("dotenv");
dotenv.config();

const OpenAI = require("openai");
const nodemailer = require("nodemailer");
const Prospect = require("../../models/prospects.js");
const EmailTemplate = require("../../models/email_template.js");

// ✅ Safe initialization
let openai = null;
if (process.env.OPENAI_KEY && process.env.OPENAI_KEY.trim() !== "") {
  try {
    openai = new OpenAI({ apiKey: process.env.OPENAI_KEY });
  } catch (err) {
    console.warn("⚠️ OpenAI client failed to initialize:", err.message);
  }
} else {
  console.warn("⚠️ OPENAI_KEY missing — AI features disabled.");
}

// ✅ Blog generator (works with or without AI)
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

// ✅ Email generator with fallback
const AIGenerateAndSendEmails = async (req, res) => {
  const { templateId, prospectIds } = req.body;

  const template = await EmailTemplate.find({ _id: templateId });
  const { title, subject, body } = template[0];
  console.log(title, subject, body);

  if (!Array.isArray(prospectIds) || prospectIds.length === 0) {
    return res
      .status(400)
      .json({ success: false, message: "No prospect IDs provided." });
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.SMTP_EMAIL,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  let results = [];
  const prospects = await Prospect.find({ _id: { $in: prospectIds } });

  for (const prospect of prospects) {
    try {
      let htmlEmail = `<p>Hi ${prospect.name || "there"},</p>
      <p>This is Marco from The Window Knight. Just wanted to follow up and see if your business could use some professional window cleaning. We work with many local storefronts and would be happy to stop by for a quote.</p>
      <p>Best,<br>Marco Khodr MacEwen<br>480-822-0511<br>marco@thewindowknight.com</p>`;

      if (openai) {
        const chatResponse = await openai.chat.completions.create({
          model: "gpt-4.1",
          messages: [
            {
              role: "system",
              content: `You're a professional email copywriter for a window cleaning business.`,
            },
            {
              role: "user",
              content: `Prospect: ${prospect.name}\nBusiness Type: ${
                prospect.businessType || "Unknown"
              }\nPrompt: ${body}`,
            },
          ],
        });
        htmlEmail = chatResponse.choices[0].message.content;
      } else {
        console.warn(
          `⚠️ No AI available. Using default template for ${prospect.email}`
        );
      }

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
      console.error(`Error sending to ${prospect.email}:`, err);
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

module.exports = {
  AIGenerateBlog,
  AIGenerateAndSendEmails,
};

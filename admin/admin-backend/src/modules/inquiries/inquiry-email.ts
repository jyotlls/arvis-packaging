/**
 * Notification e-mail for a new website inquiry: table layout with inline styles only (what Gmail, Outlook and
 * Apple Mail all render), 600px wide, with a plain-text twin. Colours follow the Megan Surfaces site palette.
 */
export interface InquiryEmailInput {
  brand: string;
  type: string;
  name: string;
  email: string;
  countryCode: string;
  phone?: string | null;
  message: string;
  productName?: string | null;
  sourcePage?: string | null;
  createdAt: Date;
}

const C = {
  ivory: "#f6f4f0",
  card: "#ffffff",
  charcoal: "#242522",
  terracotta: "#ad725b",
  terracottaDeep: "#85513d",
  stone: "#5e5a52",
  taupe: "#a69b8b",
  line: "#e4ded4",
};
const FONT = "'Segoe UI',Helvetica,Arial,sans-serif";

const esc = (v: string) =>
  v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** Only http(s) links are made clickable; anything else is shown as plain text. */
const safeHref = (v: string) => (/^https?:\/\//i.test(v) ? esc(v) : null);

/** The website form puts "Enquiry type / Company / Country" lines above the visitor's own text. */
function splitMessage(raw: string) {
  const meta: Record<string, string> = {};
  const lines = raw.split(/\r?\n/);
  let i = 0;
  for (; i < lines.length; i++) {
    const m = lines[i].match(/^(Enquiry type|Company|Country):\s*(.+)$/);
    if (!m) break;
    meta[m[1]] = m[2].trim();
  }
  const body = lines.slice(i).join("\n").trim();
  return { meta, body: body === "(No message provided)" ? "" : body };
}

const dateText = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(d) + " IST";

export function renderInquiryEmail(i: InquiryEmailInput) {
  const { meta, body } = splitMessage(i.message);
  const phone = i.phone ? `${i.countryCode} ${i.phone}` : null;
  const phoneDigits = i.phone ? `${i.countryCode}${i.phone}`.replace(/[^\d]/g, "") : null;
  const topic = meta["Enquiry type"] ?? (i.type === "PRODUCT" ? "Product enquiry" : "Contact enquiry");
  const when = dateText(i.createdAt);
  const brand = i.brand || "Website";
  const subjectName = i.name.replace(/[\r\n]+/g, " ");

  const rows: [string, string, string?][] = [
    ["Name", esc(i.name)],
    ["Email", `<a href="mailto:${esc(i.email)}" style="color:${C.terracottaDeep};text-decoration:none;">${esc(i.email)}</a>`],
    ...(phone
      ? [["Phone / WhatsApp", `<a href="tel:+${phoneDigits}" style="color:${C.terracottaDeep};text-decoration:none;">${esc(phone)}</a>`] as [string, string]]
      : []),
    ...(meta["Company"] ? [["Company", esc(meta["Company"])] as [string, string]] : []),
    ...(meta["Country"] ? [["Country", esc(meta["Country"])] as [string, string]] : []),
    ...(i.productName ? [["Product", esc(i.productName)] as [string, string]] : []),
    ["Enquiry type", esc(topic)],
  ];

  const detailRows = rows
    .map(
      ([k, v], idx) => `
        <tr>
          <td style="padding:12px 0;${idx ? `border-top:1px solid ${C.line};` : ""}width:36%;font:600 11px/1.4 ${FONT};letter-spacing:.08em;text-transform:uppercase;color:${C.taupe};vertical-align:top;">${k}</td>
          <td style="padding:12px 0;${idx ? `border-top:1px solid ${C.line};` : ""}font:400 15px/1.5 ${FONT};color:${C.charcoal};vertical-align:top;">${v}</td>
        </tr>`,
    )
    .join("");

  const button = (href: string, label: string, primary: boolean) =>
    `<a href="${href}" style="display:inline-block;margin:0 10px 10px 0;padding:13px 24px;border-radius:999px;font:600 14px/1 ${FONT};text-decoration:none;${
      primary
        ? `background:${C.terracotta};color:#ffffff;border:1px solid ${C.terracotta};`
        : `background:#ffffff;color:${C.terracottaDeep};border:1px solid ${C.terracotta};`
    }">${label}</a>`;

  const src = i.sourcePage ? safeHref(i.sourcePage) : null;
  const subjectLine = `Re: Your enquiry to ${brand}`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<title>New enquiry from ${esc(subjectName)}</title>
</head>
<body style="margin:0;padding:0;background:${C.ivory};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(subjectName)} sent a new enquiry through the ${esc(brand)} website. ${esc(topic)}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.ivory};">
  <tr><td align="center" style="padding:32px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;">
      <tr><td style="background:${C.charcoal};padding:30px 36px;border-radius:14px 14px 0 0;">
        <div style="font:600 13px/1 ${FONT};letter-spacing:.32em;text-transform:uppercase;color:#ffffff;">${esc(brand)}</div>
        <div style="margin-top:10px;width:36px;height:2px;background:${C.terracotta};font-size:0;line-height:0;">&nbsp;</div>
      </td></tr>
      <tr><td style="background:${C.card};padding:36px 36px 8px;">
        <div style="font:600 11px/1 ${FONT};letter-spacing:.14em;text-transform:uppercase;color:${C.terracotta};">New website enquiry</div>
        <h1 style="margin:12px 0 6px;font:400 26px/1.25 Georgia,'Times New Roman',serif;color:${C.charcoal};">${esc(i.name)} would like to hear from you</h1>
        <p style="margin:0 0 24px;font:400 14px/1.6 ${FONT};color:${C.stone};">Received ${esc(when)}</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:2px solid ${C.charcoal};">${detailRows}
        </table>
      </td></tr>
      <tr><td style="background:${C.card};padding:24px 36px 8px;">
        <div style="font:600 11px/1 ${FONT};letter-spacing:.08em;text-transform:uppercase;color:${C.taupe};margin-bottom:10px;">Message</div>
        <div style="background:${C.ivory};border-left:3px solid ${C.terracotta};border-radius:4px;padding:18px 20px;font:400 15px/1.7 ${FONT};color:${C.charcoal};">${
          body ? esc(body).replace(/\n/g, "<br>") : `<span style="color:${C.stone};font-style:italic;">No message was written.</span>`
        }</div>
      </td></tr>
      <tr><td style="background:${C.card};padding:26px 36px 34px;">
        ${button(`mailto:${esc(i.email)}?subject=${encodeURIComponent(subjectLine)}`, "Reply by email", true)}${
          phoneDigits ? button(`https://wa.me/${phoneDigits}`, "WhatsApp", false) : ""
        }
      </td></tr>
      <tr><td style="background:#faf8f5;border-top:1px solid ${C.line};padding:20px 36px;border-radius:0 0 14px 14px;">
        <p style="margin:0;font:400 12px/1.7 ${FONT};color:${C.stone};">${
          src ? `Sent from <a href="${src}" style="color:${C.stone};">${src}</a><br>` : ""
        }This notification was generated by the ${esc(brand)} website enquiry form. The visitor's details are stored under <strong>Inquiries</strong> in your admin panel. You can change who receives these e-mails in <strong>Settings → Notifications</strong>.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = [
    `New website enquiry — ${brand}`,
    `Received ${when}`,
    "",
    `Name: ${i.name}`,
    `Email: ${i.email}`,
    phone ? `Phone / WhatsApp: ${phone}` : null,
    meta["Company"] ? `Company: ${meta["Company"]}` : null,
    meta["Country"] ? `Country: ${meta["Country"]}` : null,
    i.productName ? `Product: ${i.productName}` : null,
    `Enquiry type: ${topic}`,
    "",
    "Message:",
    body || "(No message provided)",
    "",
    i.sourcePage ? `Sent from: ${i.sourcePage}` : null,
    `Reply to this e-mail to answer ${i.name} directly.`,
  ]
    .filter((l): l is string => typeof l === "string")
    .join("\n");

  return { subject: `New enquiry from ${subjectName} — ${topic}`, html, text };
}

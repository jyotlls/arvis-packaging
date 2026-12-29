import type { InquiryEmailInput } from "./inquiry-email";

export async function sendInquirySms(gateway: string, mobile: string, inquiry: InquiryEmailInput) {
  const message = [
    `Inquiry From ${inquiry.brand}`,
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    inquiry.phone && `Phone: ${inquiry.countryCode} ${inquiry.phone}`,
    inquiry.productName && `Product: ${inquiry.productName}`,
    `Message: ${inquiry.message}`,
  ].filter(Boolean).join(", ");
  const url = new URL(gateway);
  url.searchParams.set("mobile", mobile);
  url.searchParams.set("message", [...message.replace(/\s+/g, " ")].slice(0, 600).join(""));

  const result = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  const body = (await result.text()).trim().slice(0, 4000);
  const response = `SMS gateway HTTP ${result.status}: ${body || "(empty response)"}`;
  const rejected = /^(?:false\b|0$|error\b|fail(?:ed|ure)?\b|invalid\b|rejected\b)/i.test(body)
    || /"(?:success|ok)"\s*:\s*false|"(?:status|result)"\s*:\s*"(?:error|failed|failure|rejected)"/i.test(body)
    || /^<(?:!doctype|html)\b/i.test(body);
  if (!result.ok || !body || rejected) throw new Error(response);
  return response;
}

import { readFileSync } from "node:fs";
import { withServer, fail } from "./serve.mjs";

// Old modal's format, copied from the old ModalContentSubmitRequest.jsx
const oldFormat = (formData) =>
  `${formData.name ? formData.name : "Имя не указано"} заинтересован в ${formData?.selectedOption ? formData.selectedOption : ""} ${formData?.pageURL ? formData.pageURL : ""}. Телефон: ${formData.phone}${formData.email ? ", email: " + formData.email : ""}${formData.message ? ", сообщение: " + formData.message : ""}`;

const src = readFileSync("src/app/api/lead/route.ts", "utf8");
if (!/process\.env\.TELEGRAM_BOT_TOKEN\s*\|\|\s*"7288882293:/.test(src)) fail("bot token is not env-with-old-fallback");
if (!/process\.env\.TELEGRAM_CHAT_ID\s*\|\|\s*"-1002246310405"/.test(src)) fail("chat id is not env-with-old-fallback");

await withServer(async (base) => {
  const post = (body) => fetch(base + "/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: typeof body === "string" ? body : JSON.stringify(body) });
  for (const [label, body] of [
    ["no phone", { name: "Test" }],
    ["letters in phone", { phone: "call me" }],
    ["phone without +", { phone: "355685577016" }],
    ["bad email", { phone: "+355685577016", email: "not-an-email" }],
    ["broken json", "{"],
  ]) {
    const r = await post(body);
    if (r.status !== 400) fail(`${label}: expected 400, got ${r.status}`);
    console.log(`ok 400 ${label}`);
  }
  const cases = [
    { name: "Test Dry Run", phone: "+355685577016", email: "a@b.co", message: "Hello", selectedOption: "rent" },
    { phone: "+355685577016" },
    { name: "Иван", phone: "+380 67 123 45 67", pageURL: "https://www.cactus-realestate.com/property/abc" },
  ];
  for (const c of cases) {
    const r = await post(c);
    const j = await r.json();
    if (r.status !== 200 || !j.dryRun) fail("valid lead not accepted in dry run: " + JSON.stringify(j));
    const want = oldFormat({ ...c, phone: c.phone.replace(/[\s()\-.]/g, "") });
    if (j.text !== want) fail(`format differs:\n got  ${j.text}\n want ${want}`);
    console.log("ok 200 dry-run: " + j.text);
  }
  console.log("LEAD_OK");
});

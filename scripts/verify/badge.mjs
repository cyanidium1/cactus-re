import { withServer, fail, get } from "./serve.mjs";

await withServer(async (base) => {
  for (const p of ["/", "/en", "/contact", "/en/privacy"]) {
    const html = await (await get(base + p)).text();
    const footer = (/<footer[\s\S]*<\/footer>/.exec(html) || [""])[0];
    if (!footer) fail(`${p}: no footer`);
    const credit = (/data-credit="code-site"[\s\S]*?<\/a>/.exec(footer) || [""])[0];
    if (!/Created by/.test(credit)) fail(`${p}: no "Created by" caption`);
    if (!/href="https:\/\/code-site\.art"/.test(credit)) fail(`${p}: no link to https://code-site.art`);
    if (!/CODE-SITE\.ART/.test(credit)) fail(`${p}: no CODE-SITE.ART text`);
    if (!/viewBox="0 0 18 17"/.test(credit) || !/M12\.5389 4\.6733/.test(credit)) fail(`${p}: no code-site tag icon`);
    if (!/whitespace-nowrap/.test(credit)) fail(`${p}: credit may wrap`);
    const yr = new Date().getFullYear();
    if (!footer.includes(`2023–${yr} Cactus Real Estate`)) fail(`${p}: footer line is not "2023–${yr} Cactus Real Estate"`);
    if (/Made with love|©/.test(footer)) fail(`${p}: old "© … Made with love" line still in the footer`);
    if (/cenedium|cyanidium|cenidium/i.test(html.replace(/<script[\s\S]*?<\/script>/g, ""))) fail(`${p}: old developer mark still on the page`);
    console.log(`ok ${p}`);
  }
  console.log("BADGE_OK");
});

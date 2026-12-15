// Builds the 1200x630 JPEG used for link previews (Telegram, WhatsApp, Facebook) from the first hero photo.
import sharp from "sharp";
await sharp("public/images/slider1.jpg").resize(1200, 630, { fit: "cover", position: "centre" }).jpeg({ quality: 82, mozjpeg: true }).toFile("public/images/og-cover.jpg");
console.log("public/images/og-cover.jpg");

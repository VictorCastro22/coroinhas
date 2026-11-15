// Gera os ícones do app (PWA) a partir de public/logo.png.
// Uso: npm run icones
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const ORIGEM = "public/logo.png";
const DESTINO = "public/icons";
const FUNDO = "#F2EDD4"; // mesma cor da barra do site / theme_color

await mkdir(DESTINO, { recursive: true });

/** Logo centralizado numa tela quadrada, ocupando `escala` do tamanho. */
async function icone(arquivo, tamanho, escala, fundo) {
  const lado = Math.round(tamanho * escala);
  const logo = await sharp(ORIGEM).resize(lado, lado, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  await sharp({
    create: {
      width: tamanho,
      height: tamanho,
      channels: 4,
      background: fundo ?? { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: logo, gravity: "center" }])
    .png({ compressionLevel: 9 })
    .toFile(`${DESTINO}/${arquivo}`);
  console.log("✔", `${DESTINO}/${arquivo}`);
}

await icone("icon-192.png", 192, 0.92);
await icone("icon-512.png", 512, 0.92);
// Android recorta ícones "maskable" em círculo/gota: logo dentro da zona segura (~80%) e fundo sólido.
await icone("icon-maskable-512.png", 512, 0.8, FUNDO);
// iPhone não aceita transparência no ícone da tela inicial.
await icone("apple-touch-icon-180.png", 180, 1, FUNDO);
await icone("favicon-32.png", 32, 1);

// Chapéu de Natal usado nos cards em dezembro: era 4282px / 14 MB.
await sharp("public/chapeu-natal.png").resize(160, 160, { fit: "inside" }).png({ compressionLevel: 9, palette: true }).toFile("public/chapeu-natal.min.png");
console.log("✔ public/chapeu-natal.min.png");

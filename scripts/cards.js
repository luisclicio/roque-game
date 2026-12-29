const { piece } = await import(process.cwd() + "/src/ui/art.js");
for (const about of [false, true]) {
  const rows = about
    ? [" r k ", "     ", "  N  ", "     ", " K R "]
    : ["rbqkb", "pp pp", "     ", "  p  ", "  P  "];
  const cells = [...rows.join("")]
    .map(
      (p, i) =>
        `<div style="background:${(i === 12 && about) || (i === 17 && !about) ? "#c1fa60" : i % 2 ? "#9daab0" : "#f4f7f7"}">${piece(p)}</div>`,
    )
    .join("");
  await Bun.write(
    process.argv[2] + "/" + (about ? "about" : "home") + "-og.html",
    `<!doctype html><meta charset="utf-8"><style>body{background:#192127;color:white;margin:0;--black:#151c20;--light:white;font:600 35px system-ui;overflow:hidden}article{margin:88px 0 0 84px}section{position:absolute;right:64px;top:62px;display:grid;grid-template-columns:repeat(5,101px);overflow:hidden;border-radius:26px}section div{height:101px;display:grid;place-items:center}section svg{width:87px}h1{font-size:143px;line-height:1.05;letter-spacing:-9px;margin:18px 0 26px}small{font-size:29px;color:#c1fa60}p{margin:26px 0;font-size:44px;font-weight:500;line-height:1.28;letter-spacing:-1.4px}</style><article>${(await Bun.file("src/icon.svg").text()).replace("<svg ", "<svg width='108' style='margin:-18px' ")}<h1>Roque</h1><p>${about ? "Conheça o jogo<br>e suas peças." : "Xadrez solo ou a dois.<br>Treino no seu ritmo."}</p><small>${about ? "Sobre o Roque" : "Jogue no navegador"}</small></article><section>${cells}</section>`,
  );
}

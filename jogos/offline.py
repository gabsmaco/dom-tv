#!/usr/bin/env python3
"""Refaz jogos/offline.json, a lista de arquivos que cada jogo precisa para abrir sem internet.
Rode depois de mudar qualquer coisa em jogos/:  python3 jogos/offline.py"""
import hashlib, json, pathlib, re
AQUI = pathlib.Path(__file__).resolve().parent
# documento, licenca e arquivo de quem desenvolve nao fazem falta para jogar
FORA = re.compile(r"(^|/)(\.[^/]+|LICENSE[^/]*|COPYING[^/]*|ORIGEM\.txt|PROVENANCE[^/]*|CREDITS\.md|[^/]*\.(md|js\.map|css\.map|scss|py|sh))$", re.I)
NAO_USA = re.compile(r"^(porquinho/(assets/kenney-extras|specs)/|hexgl/libs/Editor)")      # veio no pacote, mas o jogo nao abre
COMUM = ["jogar.html", "progresso.html", "progresso.js", "familia.js", "inicio.js", "jogar.js", "ponte.js", "offline.js", "offline.json", "lista.json"]
RETRO = ["retro/tocar.html", "retro/gb.js", "retro/gb/binjgb.js", "retro/gb/binjgb.wasm"]
SEM = {"meu"}                                        # usa os emuladores grandes e um arquivo da pessoa
EMU = ["retro/fflate.js"] + ["retro/dados/" + n for n in ("loader.js", "emulator.min.js", "emulator.min.css", "localization/pt-BR.json", "compression/extract7z.js")]
EXTRA = {"freedoom": EMU + ["retro/dados/cores/reports/prboom.json", "retro/dados/cores/prboom-legacy-wasm.data"]}      # usa o motor do emulador

def arquivos(j):
    if j.get("rom"): l = RETRO + ["retro/roms/" + j["rom"]]
    else: l = [p.relative_to(AQUI).as_posix() for p in sorted((AQUI / j["id"]).rglob("*")) if p.is_file()]
    texto = "".join(p.read_text("utf8", "ignore") for p in (AQUI / j["id"]).glob("*.html")) if not j.get("rom") else ""
    l += [n for n in sorted(set(re.findall(r'["\']\.\./([\w.-]+\.(?:js|css))', texto))) if n not in COMUM and (AQUI / n).is_file()]      # arquivos que varios jogos dividem
    for n in EXTRA.get(j["id"], []):
        if not (AQUI / n).is_file(): raise SystemExit(j["id"] + ": falta " + n)
        l.append(n)
    if j.get("capa") != 0: l.append("capas/%s.jpg" % j["id"])
    return [n for n in l if not FORA.search(n) and not NAO_USA.search(n)]

jogos = {}
for j in json.loads((AQUI / "lista.json").read_text("utf8"))["jogos"]:
    if j["id"] in SEM: continue
    l = arquivos(j); soma = hashlib.sha256()
    for n in l: soma.update(n.encode() + b"\0" + (AQUI / n).read_bytes())
    jogos[j["id"]] = {"v": soma.hexdigest()[:10], "b": sum((AQUI / n).stat().st_size for n in l), "a": l}
(AQUI / "offline.json").write_text(json.dumps({"comum": COMUM, "jogos": jogos}, ensure_ascii=False, separators=(",", ":")) + "\n", "utf8")
print(len(jogos), "jogos,", sum(j["b"] for j in jogos.values()) // 1048576, "MB")

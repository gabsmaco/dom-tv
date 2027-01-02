#!/usr/bin/env python3
"""Confere os arquivos do site sem abrir o navegador. Uso: python3 .github/testes/conferir.py [pasta do site]
Nao usa chave nenhuma: olha so o arquivo trancado do app, o versao.json, o logins.json e a lista de jogos."""
import datetime, hashlib, json, pathlib, re, subprocess, sys
S = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[2]); erros = []
def confere(ok, texto):
    if not ok: erros.append(texto)
    return ok
def ler(nome):
    try: return json.loads((S / nome).read_text(encoding="utf8"))
    except (OSError, ValueError) as e: confere(False, f"{nome}: nao deu para ler ({e})")

def app(nome):
    v = ler(nome)
    if not isinstance(v, dict): return confere(v is None, f"{nome}: formato errado")
    for campo, tipo in (("codigo", int), ("nome", str), ("minimo", int), ("arquivo", str), ("tamanho", int), ("sha256", str), ("novidades", list)):
        if not confere(type(v.get(campo)) is tipo, f"{nome}: falta o campo {campo} ou o tipo esta errado"): return
    if not confere(re.fullmatch(r"domtv-[\w.-]+\.bin", v["arquivo"]), f"{nome}: nome de arquivo estranho: {v['arquivo']}"): return
    a = S / "app" / v["arquivo"]
    if not confere(a.is_file(), f"{nome}: o arquivo {v['arquivo']} nao esta na pasta app"): return
    b = a.read_bytes()
    confere(len(b) == v["tamanho"], f"{nome}: tamanho {v['tamanho']}, mas o arquivo tem {len(b)}")
    confere(hashlib.sha256(b).hexdigest() == v["sha256"].lower(), f"{nome}: o sha256 nao bate com {v['arquivo']}")
    confere(b[:2] != b"PK", f"{nome}: {v['arquivo']} esta destrancado; nao publique")
    confere(v["novidades"] and all(isinstance(x, str) and x.strip() for x in v["novidades"]), f"{nome}: faltam as novidades")
    return v

atual = app("app/versao.json")
# arquivos opcionais: canal de teste, versao guardada para voltar e a tela "O que ha de novo"
teste, antiga = (app(n) if (S / n).exists() else None for n in ("app/versao-teste.json", "app/anterior.json"))
if atual and teste: confere(teste["codigo"] > atual["codigo"], "versao-teste.json: o codigo tem de ser maior que o da versao normal")
if atual and antiga: confere(antiga["codigo"] < atual["codigo"], "anterior.json: o codigo tem de ser menor que o da versao normal")
if atual:
    usados = {v["arquivo"] for v in (atual, teste, antiga) if v}; sobra = sorted(x.name for x in (S / "app").glob("*.bin") if x.name not in usados)
    confere(not sobra, "app: arquivo que nenhuma versao usa: " + ", ".join(sobra))
def dia(t):
    try: return bool(re.fullmatch(r"\d{4}-\d\d-\d\d", t)) and bool(datetime.date.fromisoformat(t))
    except (TypeError, ValueError): return False
if (S / "app/historico.json").exists():
    h = ler("app/historico.json")
    if confere(isinstance(h, list) and h and all(isinstance(x, dict) and type(x.get("codigo")) is int and isinstance(x.get("nome"), str) and dia(x.get("data")) and isinstance(x.get("novidades"), list) and x["novidades"] and all(isinstance(n, str) and n.strip() for n in x["novidades"]) for x in h), "historico.json: formato errado"):
        c = [x["codigo"] for x in h]
        confere(c == sorted(set(c), reverse=True), "historico.json: fora de ordem ou com versao repetida")
        confere(not atual or c[0] == atual["codigo"], "historico.json: a primeira versao nao e a que esta no ar")
# a versao nunca pode diminuir nem mudar de arquivo com o mesmo codigo: as TVs nao atualizariam
base = subprocess.run(["git", "-C", str(S), "show", "origin/main:app/versao.json"], capture_output=True, text=True)
if atual and base.returncode == 0:
    antes = json.loads(base.stdout)
    confere(atual["codigo"] >= antes["codigo"], f"versao.json: o codigo caiu de {antes['codigo']} para {atual['codigo']}")
    confere(atual["codigo"] != antes["codigo"] or atual["sha256"] == antes["sha256"], "versao.json: o app mudou sem aumentar o codigo")

l = ler("logins.json")
if l is not None: confere(isinstance(l, dict) and isinstance(l.get("n"), dict) and l["n"] and all(isinstance(x, dict) and x.get("s") and x.get("c") for x in l["n"].values()), "logins.json: lista vazia ou incompleta; ninguem conseguiria entrar")
p = S / "pagina.bin"; confere(p.is_file() and p.stat().st_size > 100000 and p.read_bytes()[:2] != b"\x1f\x8b", "pagina.bin: falta, esta pequena demais ou destrancada")

j = ler("jogos/lista.json") or {}; creditos = (S / "jogos/creditos.html").read_text(encoding="utf8"); ids = [x["id"] for x in j.get("jogos", [])]
confere(ids and len(ids) == len(set(ids)), "lista.json: vazia ou com jogo repetido")
for x in j.get("jogos", []):
    i = x["id"]
    confere((S / "jogos" / x.get("url", i + "/index.html").split("?")[0]).is_file(), f"{i}: falta a pagina do jogo")
    confere(x.get("capa") == 0 or i == "meu" or (S / f"jogos/capas/{i}.jpg").is_file(), f"{i}: falta a capa")
    confere(x.get("licenca") and x.get("autor"), f"{i}: falta autor ou licenca")
    confere(i == "meu" or x["nome"] in creditos.replace("&amp;", "&"), f"{i}: nao esta em creditos.html")
    if "url" not in x: confere((S / "jogos" / i / "ORIGEM.txt").is_file(), f"{i}: falta ORIGEM.txt")

# lista de arquivos para jogar sem internet, quando existir: precisa ser refeita a cada mudanca nos jogos
gera, off = S / "jogos/offline.py", S / "jogos/offline.json"
if gera.is_file() and off.is_file():
    antes = off.read_bytes(); r = subprocess.run([sys.executable, str(gera)], capture_output=True, text=True); depois = off.read_bytes(); off.write_bytes(antes)
    confere(r.returncode == 0, "offline.py falhou: " + r.stderr[-200:]); confere(antes == depois, "jogos/offline.json esta velho: rode python3 jogos/offline.py e inclua o arquivo")

# segredos que nunca podem aparecer neste repositorio publico
SEGREDO = re.compile(rb"#k=[\w-]{22}(?![\w-])|DOMTV1\.[\w-]{100,}|BEGIN (?:[A-Z]+ )?PRIVATE KEY")
nomes = subprocess.run(["git", "-C", str(S), "ls-files", "-z"], capture_output=True).stdout.decode().split("\0")
for n in filter(None, nomes):
    f = S / n
    confere(not re.search(r"(^|/)chave/|\.(jks|keystore|p12|apk)$", n), f"{n}: nao pode ir para o repositorio publico")
    if f.is_file() and f.suffix in (".html", ".js", ".json", ".md", ".txt", ".py", ".yml", ".mjs"): confere(not SEGREDO.search(f.read_bytes()), f"{n}: parece ter uma chave ou um codigo de acesso")

print("\n".join("ERRO " + e for e in erros) or f"tudo certo: app {atual['nome']}, {len(ids)} jogos"); sys.exit(bool(erros))

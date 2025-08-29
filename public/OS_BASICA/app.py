import os
import sqlite3
from datetime import datetime
from pathlib import Path
from flask import Flask, render_template, request, jsonify, send_from_directory, abort

APP_DIR = Path(__file__).parent.resolve()
DB_PATH = APP_DIR / "os.db"
STATIC_DIR = APP_DIR / "static"
UPLOADS_DIR = STATIC_DIR / "uploads"
STATIC_DIR.mkdir(parents=True, exist_ok=True)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

app = Flask(__name__, static_folder=str(STATIC_DIR), template_folder=str(APP_DIR / "templates"))
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024  # 5MB

# -------------------------
# DB helpers
# -------------------------
def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute("""
        CREATE TABLE IF NOT EXISTS clientes (
            codigo TEXT PRIMARY KEY,
            nome   TEXT NOT NULL
        )""")
        cur.execute("""
        CREATE TABLE IF NOT EXISTS servicos (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            nome       TEXT NOT NULL,
            valor_unit REAL NOT NULL
        )""")
        cur.execute("""
        CREATE TABLE IF NOT EXISTS responsaveis (
            id   INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL
        )""")
        cur.execute("""
        CREATE TABLE IF NOT EXISTS settings (
            chave TEXT PRIMARY KEY,
            valor TEXT
        )""")
        cur.execute("""
        CREATE TABLE IF NOT EXISTS ordens (
            id             INTEGER PRIMARY KEY AUTOINCREMENT,
            numero         TEXT NOT NULL,
            data_os        TEXT NOT NULL,
            cliente_codigo TEXT NOT NULL,
            servico_id     INTEGER NOT NULL,
            valor_unit     REAL NOT NULL,
            quantidade     INTEGER NOT NULL,
            total          REAL NOT NULL,
            descricao      TEXT,
            responsavel_id INTEGER,
            FOREIGN KEY(cliente_codigo) REFERENCES clientes(codigo),
            FOREIGN KEY(servico_id) REFERENCES servicos(id),
            FOREIGN KEY(responsavel_id) REFERENCES responsaveis(id)
        )""")
        cur.execute("CREATE UNIQUE INDEX IF NOT EXISTS uq_ordens_numero ON ordens(numero)")
        conn.commit()

init_db()

# -------------------------
# Página principal
# -------------------------
@app.route("/")
def index():
    return render_template("index.html")

# -------------------------
# APIs — Clientes
# -------------------------
@app.get("/api/clientes")
def api_clientes_list():
    with get_conn() as conn:
        cur = conn.execute("SELECT codigo, nome FROM clientes ORDER BY codigo")
        return jsonify([dict(r) for r in cur.fetchall()])

@app.post("/api/clientes")
def api_clientes_create():
    data = request.get_json(force=True)
    codigo = (data.get("codigo") or "").strip()
    nome = (data.get("nome") or "").strip()
    if not codigo or not nome:
        return "Informe código e nome.", 400
    try:
        with get_conn() as conn:
            conn.execute("INSERT INTO clientes(codigo, nome) VALUES (?,?)", (codigo, nome))
            conn.commit()
        return "", 201
    except sqlite3.IntegrityError:
        return "Código de cliente já existe.", 409

@app.put("/api/clientes/<codigo>")
def api_clientes_update(codigo):
    data = request.get_json(force=True)
    nome = (data.get("nome") or "").strip()
    if not nome:
        return "Informe o nome.", 400
    with get_conn() as conn:
        cur = conn.execute("UPDATE clientes SET nome=? WHERE codigo=?", (nome, codigo))
        conn.commit()
        if cur.rowcount == 0:
            return "Cliente não encontrado.", 404
    return "", 204

@app.delete("/api/clientes/<codigo>")
def api_clientes_delete(codigo):
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM clientes WHERE codigo=?", (codigo,))
        conn.commit()
        if cur.rowcount == 0:
            return "Cliente não encontrado.", 404
    return "", 204

# -------------------------
# APIs — Serviços
# -------------------------
@app.get("/api/servicos")
def api_servicos_list():
    with get_conn() as conn:
        cur = conn.execute("SELECT id, nome, valor_unit FROM servicos ORDER BY id")
        return jsonify([dict(r) for r in cur.fetchall()])

@app.post("/api/servicos")
def api_servicos_create():
    data = request.get_json(force=True)
    nome = (data.get("nome") or "").strip()
    valor_unit = data.get("valor_unit")
    try:
        valor_unit = float(valor_unit)
    except:
        return "Valor unitário inválido.", 400
    if not nome or valor_unit <= 0:
        return "Informe nome e valor unitário > 0.", 400
    with get_conn() as conn:
        conn.execute("INSERT INTO servicos(nome, valor_unit) VALUES (?,?)", (nome, valor_unit))
        conn.commit()
    return "", 201

@app.put("/api/servicos/<int:sid>")
def api_servicos_update(sid):
    data = request.get_json(force=True)
    nome = (data.get("nome") or "").strip()
    valor_unit = data.get("valor_unit")
    try:
        valor_unit = float(valor_unit)
    except:
        return "Valor unitário inválido.", 400
    if not nome or valor_unit <= 0:
        return "Informe nome e valor unitário > 0.", 400
    with get_conn() as conn:
        cur = conn.execute("UPDATE servicos SET nome=?, valor_unit=? WHERE id=?", (nome, valor_unit, sid))
        conn.commit()
        if cur.rowcount == 0:
            return "Serviço não encontrado.", 404
    return "", 204

@app.delete("/api/servicos/<int:sid>")
def api_servicos_delete(sid):
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM servicos WHERE id=?", (sid,))
        conn.commit()
        if cur.rowcount == 0:
            return "Serviço não encontrado.", 404
    return "", 204

# -------------------------
# APIs — Responsáveis
# -------------------------
@app.get("/api/responsaveis")
def api_resp_list():
    with get_conn() as conn:
        cur = conn.execute("SELECT id, nome FROM responsaveis ORDER BY id")
        return jsonify([dict(r) for r in cur.fetchall()])

@app.post("/api/responsaveis")
def api_resp_create():
    data = request.get_json(force=True)
    nome = (data.get("nome") or "").strip()
    if not nome:
        return "Informe o nome.", 400
    with get_conn() as conn:
        conn.execute("INSERT INTO responsaveis(nome) VALUES (?)", (nome,))
        conn.commit()
    return "", 201

# -------------------------
# APIs — Logo (settings)
# -------------------------
def _logo_url():
    with get_conn() as conn:
        cur = conn.execute("SELECT valor FROM settings WHERE chave='logo_path'")
        row = cur.fetchone()
        if row and row["valor"] and os.path.exists(row["valor"]):
            return "/static/uploads/" + os.path.basename(row["valor"])
    return None

@app.get("/api/settings/logo")
def api_logo_get():
    return jsonify({"url": _logo_url()})

@app.post("/api/settings/logo")
def api_logo_set():
    if "logo" not in request.files:
        return "Arquivo não enviado.", 400
    f = request.files["logo"]
    if not f.filename:
        return "Arquivo inválido.", 400
    ext = os.path.splitext(f.filename)[1].lower()
    if ext not in [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"]:
        return "Formato não suportado.", 400
    fname = f"logo_{int(datetime.now().timestamp())}{ext}"
    dest = UPLOADS_DIR / fname
    f.save(dest)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO settings(chave, valor) VALUES('logo_path', ?) "
            "ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor",
            (str(dest),),
        )
        conn.commit()
    return "", 204

# -------------------------
# APIs — Ordens de Serviço
# -------------------------
@app.get("/api/ordens")
def api_ordens_list():
    limit = int(request.args.get("limit", 100))
    with get_conn() as conn:
        cur = conn.execute("""
          SELECT o.id, o.numero, o.data_os, o.cliente_codigo,
                 s.nome AS servico_nome, o.quantidade, o.total
          FROM ordens o
          JOIN servicos s ON s.id = o.servico_id
          ORDER BY o.id DESC
          LIMIT ?
        """, (limit,))
        return jsonify([dict(r) for r in cur.fetchall()])

@app.get("/api/ordens/<int:oid>")
def api_ordem_get(oid):
    with get_conn() as conn:
        cur = conn.execute("""
          SELECT o.*, c.nome AS cliente_nome, s.nome AS servico_nome,
                 r.nome AS responsavel_nome
          FROM ordens o
          JOIN clientes c ON c.codigo = o.cliente_codigo
          JOIN servicos s ON s.id = o.servico_id
          LEFT JOIN responsaveis r ON r.id = o.responsavel_id
          WHERE o.id = ?
        """, (oid,))
        row = cur.fetchone()
        if not row: return abort(404)
        return jsonify(dict(row))

@app.post("/api/ordens")
def api_ordem_create():
    data = request.get_json(force=True)
    cliente_codigo = (data.get("cliente_codigo") or "").strip()
    servico_id = data.get("servico_id")
    valor_unit = float(data.get("valor_unit") or 0)
    quantidade = int(data.get("quantidade") or 0)
    total = float(data.get("total") or 0)
    data_os = (data.get("data_os") or "").strip()
    descricao = (data.get("descricao") or "").strip()

    # responsável obrigatório
    try:
        responsavel_id = int(data.get("responsavel_id"))
    except (TypeError, ValueError):
        responsavel_id = None

    if (not cliente_codigo or not servico_id or
        valor_unit <= 0 or quantidade <= 0 or total <= 0 or not data_os or
        not responsavel_id or responsavel_id <= 0):
        return "Dados insuficientes. Selecione cliente, serviço e responsável.", 400

    try:
        dt = datetime.strptime(data_os, "%Y-%m-%d")
    except ValueError:
        return "Data inválida (use AAAA-MM-DD).", 400

    dia = dt.strftime("%Y%m%d")
    prefixo = f"{cliente_codigo}-{servico_id}-{dia}"

    with get_conn() as conn:
        cur = conn.execute(
            "SELECT numero FROM ordens WHERE numero = ? OR numero LIKE ?",
            (prefixo, prefixo + "-%")
        )
        existentes = [r["numero"] for r in cur.fetchall()]
        if prefixo not in existentes:
            numero = prefixo
        else:
            max_n = 0
            for s in existentes:
                partes = s.split("-")
                if len(partes) >= 4 and partes[-1].isdigit():
                    max_n = max(max_n, int(partes[-1]))
            numero = f"{prefixo}-{max_n+1:02d}"

        conn.execute("""
            INSERT INTO ordens(
                numero, data_os, cliente_codigo, servico_id, valor_unit,
                quantidade, total, descricao, responsavel_id
            ) VALUES (?,?,?,?,?,?,?,?,?)
        """, (numero, data_os, cliente_codigo, int(servico_id), valor_unit,
              quantidade, total, descricao, responsavel_id))
        conn.commit()
        oid = conn.execute("SELECT last_insert_rowid() AS id").fetchone()["id"]

    return jsonify({"numero": numero, "id": oid}), 201

# -------------------------
# Página de visualização/print da O.S.
# -------------------------
@app.get("/os/<int:oid>")
def os_view(oid):
    with get_conn() as conn:
        cur = conn.execute("""
          SELECT o.*, c.nome AS cliente_nome, s.nome AS servico_nome,
                 r.nome AS responsavel_nome
          FROM ordens o
          JOIN clientes c ON c.codigo = o.cliente_codigo
          JOIN servicos s ON s.id = o.servico_id
          LEFT JOIN responsaveis r ON r.id = o.responsavel_id
          WHERE o.id = ?
        """, (oid,))
        row = cur.fetchone()
        if not row: return abort(404)

    return render_template("os_view.html", os=dict(row), logo_url=_logo_url())

# Arquivos estáticos (logo)
@app.route("/static/uploads/<path:filename>")
def uploaded_file(filename):
    return send_from_directory(UPLOADS_DIR, filename)

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8001"))
    app.run(host="0.0.0.0", port=port, debug=False)

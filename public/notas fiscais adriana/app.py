from flask import Flask, render_template, request, redirect, url_for, jsonify
import sqlite3

app = Flask(__name__)
DB = 'database.db'

# ---------- Helpers ----------
def _f(v):
    """Converte com segurança para float; vazio/None => 0.0"""
    try:
        return float(v)
    except (TypeError, ValueError):
        return 0.0

# ---------- DB INIT ----------
def init_db():
    conn = sqlite3.connect(DB)
    cursor = conn.cursor()

    # Tabela de clientes
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS clientes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            data_inicio TEXT,
            codigo TEXT,
            cnpj TEXT,
            nome TEXT,
            dia_vencimento TEXT,
            servico TEXT,
            valor_servico REAL
        )
    """)

    # Tabela RBT12 (valores mês a mês + anos + total e alíquotas)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS rbt12 (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            mes_calculo TEXT,
            ano_calculo TEXT,
            janeiro REAL, fevereiro REAL, marco REAL, abril REAL,
            maio REAL, junho REAL, julho REAL, agosto REAL,
            setembro REAL, outubro REAL, novembro REAL, dezembro REAL,
            ano_jan TEXT, ano_fev TEXT, ano_mar TEXT, ano_abr TEXT,
            ano_mai TEXT, ano_jun TEXT, ano_jul TEXT, ano_ago TEXT,
            ano_set TEXT, ano_out TEXT, ano_nov TEXT, ano_dez TEXT,
            total REAL,
            aliquota_efetiva REAL,
            aliquota_iss REAL,
            aliquota_das_sem_iss REAL,
            data_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    conn.commit()
    conn.close()


# ---------- ROUTES ----------
@app.route('/')
def index():
    conn = sqlite3.connect(DB)
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM clientes')
    clientes = cursor.fetchall()
    conn.close()
    return render_template('index.html', clientes=clientes)


@app.route('/salvar_cliente', methods=['POST'])
def salvar_cliente():
    dados = (
        request.form['data_inicio'],
        request.form['codigo'],
        request.form['cnpj'],
        request.form['nome'],
        request.form['dia_vencimento'],
        request.form['servico'],
        float(request.form['valor_servico'])
    )
    conn = sqlite3.connect(DB)
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO clientes (data_inicio, codigo, cnpj, nome, dia_vencimento, servico, valor_servico)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, dados)
    conn.commit()
    conn.close()
    return redirect(url_for('index'))


@app.route("/cliente/<int:id>")
def buscar_cliente(id):
    conn = sqlite3.connect(DB)
    cursor = conn.cursor()
    cursor.execute("SELECT codigo, nome, cnpj, servico, valor_servico FROM clientes WHERE id = ?", (id,))
    cliente = cursor.fetchone()
    conn.close()

    if cliente:
        return jsonify({
            "codigo": cliente[0],
            "nome": cliente[1],
            "cnpj": cliente[2],
            "servico": cliente[3],
            "valor": cliente[4]
        })
    else:
        return jsonify({"erro": "Cliente não encontrado"}), 404


@app.route('/rbt12', methods=['GET'])
def get_rbt12():
    try:
        conn = sqlite3.connect(DB)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()

        # Pega o último registro salvo
        registro = cursor.execute(
           "SELECT * FROM rbt12 ORDER BY data_registro DESC, id DESC LIMIT 1"
        ).fetchone()

        conn.close()

        if registro:
            dados = dict(registro)

            # >>> Recalcula o total SOMENTE pelos meses (corrige registros antigos)
            meses_keys = ["janeiro","fevereiro","marco","abril","maio","junho",
                          "julho","agosto","setembro","outubro","novembro","dezembro"]
            total_calc = sum(_f(dados.get(k)) for k in meses_keys)
            dados["total"] = round(total_calc, 2)

            # Log opcional
            # print("DADOS ENVIADOS:", dados)
            return jsonify(dados)

        return jsonify({})  # nenhum registro

    except Exception as e:
        print(f"[ERRO] GET /rbt12 -> {e}")
        return jsonify({"erro": "Erro interno"}), 500


# Salva os meses + total + alíquotas; mantém só 12 registros (FIFO)
@app.route("/salvar_rbt12", methods=["POST"])
def salvar_rbt12():
    data = request.json
    # print("DADOS RECEBIDOS:", data)  # Log opcional

    mes_calculo = str(data.get("mes") or "").zfill(2)
    ano_calculo = data.get("ano")

    # Converte meses com segurança
    meses_vals = [
        _f(data.get("janeiro")), _f(data.get("fevereiro")),
        _f(data.get("marco")),   _f(data.get("abril")),
        _f(data.get("maio")),    _f(data.get("junho")),
        _f(data.get("julho")),   _f(data.get("agosto")),
        _f(data.get("setembro")),_f(data.get("outubro")),
        _f(data.get("novembro")),_f(data.get("dezembro"))
    ]

    # Strings de anos (mantém como vier)
    anos_vals = [
        data.get("ano_jan", ""), data.get("ano_fev", ""),
        data.get("ano_mar", ""), data.get("ano_abr", ""),
        data.get("ano_mai", ""), data.get("ano_jun", ""),
        data.get("ano_jul", ""), data.get("ano_ago", ""),
        data.get("ano_set", ""), data.get("ano_out", ""),
        data.get("ano_nov", ""), data.get("ano_dez", "")
    ]

    # >>> CALCULA O TOTAL NO SERVIDOR (ignora 'valor' do front)
    total = round(sum(meses_vals), 2)

    aliquota_efetiva     = _f(data.get("aliquota_efetiva"))
    aliquota_iss         = _f(data.get("aliquota_iss"))
    aliquota_das_sem_iss = _f(data.get("aliquota_das_sem_iss"))

    conn = sqlite3.connect(DB)
    c = conn.cursor()

    # Atualiza se já existir o mesmo mês/ano
    c.execute("SELECT id FROM rbt12 WHERE mes_calculo = ? AND ano_calculo = ?", (mes_calculo, ano_calculo))
    existente = c.fetchone()
    if existente:
        c.execute("""
            UPDATE rbt12
SET janeiro=?, fevereiro=?, marco=?, abril=?, maio=?, junho=?, julho=?, agosto=?,
    setembro=?, outubro=?, novembro=?, dezembro=?,
    ano_jan=?, ano_fev=?, ano_mar=?, ano_abr=?, ano_mai=?, ano_jun=?,
    ano_jul=?, ano_ago=?, ano_set=?, ano_out=?, ano_nov=?, ano_dez=?,
    total=?, aliquota_efetiva=?, aliquota_iss=?, aliquota_das_sem_iss=?,
    data_registro=CURRENT_TIMESTAMP            -- <== acrescentar isso
WHERE id=?

        """, (*meses_vals, *anos_vals, total, aliquota_efetiva, aliquota_iss, aliquota_das_sem_iss, existente[0]))
    else:
        # Mantém somente 12 registros (remove o mais antigo)
        c.execute("SELECT COUNT(*) FROM rbt12")
        if (c.fetchone()[0] or 0) >= 12:
            c.execute("DELETE FROM rbt12 WHERE id = (SELECT id FROM rbt12 ORDER BY ano_calculo, mes_calculo, id LIMIT 1)")

        # Insere novo
        c.execute("""
            INSERT INTO rbt12 (
                mes_calculo, ano_calculo,
                janeiro, fevereiro, marco, abril, maio, junho, julho, agosto,
                setembro, outubro, novembro, dezembro,
                ano_jan, ano_fev, ano_mar, ano_abr, ano_mai, ano_jun,
                ano_jul, ano_ago, ano_set, ano_out, ano_nov, ano_dez,
                total, aliquota_efetiva, aliquota_iss, aliquota_das_sem_iss
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (mes_calculo, ano_calculo, *meses_vals, *anos_vals, total, aliquota_efetiva, aliquota_iss, aliquota_das_sem_iss))

    conn.commit()
    conn.close()
    return jsonify({"status": "ok"})

@app.route('/rbt12_por_periodo', methods=['GET'])
def rbt12_por_periodo():
    ano = request.args.get('ano', '').strip()
    mes = request.args.get('mes', '').strip()

    if not ano or not mes:
        return jsonify({'erro': 'Parâmetros obrigatórios: ano e mes'}), 400

    # Garante o mês zero‑pad (ex.: '2' -> '02')
    mes = str(mes).zfill(2)

    try:
        conn = sqlite3.connect(DB)
        conn.row_factory = sqlite3.Row
        cur = conn.cursor()
        row = cur.execute(
            """
            SELECT aliquota_iss, aliquota_efetiva, aliquota_das_sem_iss, total
            FROM rbt12
            WHERE ano_calculo = ? AND mes_calculo = ?
            ORDER BY id DESC
            LIMIT 1
            """,
            (ano, mes)
        ).fetchone()
        conn.close()

        if row:
            return jsonify(dict(row))
        else:
            # Não encontrado para o período solicitado
            return jsonify({})
    except Exception as e:
        print(f"[ERRO] GET /rbt12_por_periodo -> {e}")
        return jsonify({'erro': 'Erro interno'}), 500


# ---------- RUN ----------
if __name__ == '__main__':
    init_db()
    app.run(debug=True, host="0.0.0.0", port=7001)


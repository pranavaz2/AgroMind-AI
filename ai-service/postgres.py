import psycopg2
from flask import Flask, render_template, request, url_for, redirect

app = Flask(__name__)

# DATABASE CONNECTION
def db_con():
    return psycopg2.connect(
        database="flask_db",
        host="localhost",
        user="postgres",
        password="Atg@105pa",
        port="5432"
    )

# AUTO CREATE TABLE
def init_db():
    conn = db_con()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS courses (
            id SERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            fees INTEGER NOT NULL,
            duration INTEGER NOT NULL
        )
    """)

    conn.commit()
    cur.close()
    conn.close()

# HOME PAGE
@app.route('/')
def index():
    conn = db_con()
    cur = conn.cursor()

    cur.execute("SELECT * FROM courses ORDER BY id")
    data = cur.fetchall()

    cur.close()
    conn.close()

    return render_template('index.html', data=data)

# CREATE COURSE
@app.route('/create', methods=['POST'])
def create():
    conn = db_con()
    cur = conn.cursor()

    name = request.form['name']
    fees = request.form['fees']
    duration = request.form['duration']

    cur.execute(
        "INSERT INTO courses (name, fees, duration) VALUES (%s, %s, %s)",
        (name, fees, duration)
    )

    conn.commit()
    cur.close()
    conn.close()

    return redirect(url_for('index'))

# UPDATE COURSE
@app.route('/update', methods=['POST'])
def update():
    conn = db_con()
    cur = conn.cursor()

    id = request.form['id']
    name = request.form['name']
    fees = request.form['fees']
    duration = request.form['duration']

    cur.execute(
        "UPDATE courses SET name=%s, fees=%s, duration=%s WHERE id=%s",
        (name, fees, duration, id)
    )

    conn.commit()
    cur.close()
    conn.close()

    return redirect(url_for('index'))

# DELETE COURSE
@app.route('/delete', methods=['POST'])
def delete():
    conn = db_con()
    cur = conn.cursor()

    id = request.form['id']

    cur.execute(
        "DELETE FROM courses WHERE id=%s",
        (id,)
    )

    conn.commit()
    cur.close()
    conn.close()

    return redirect(url_for('index'))

# START APP
if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)

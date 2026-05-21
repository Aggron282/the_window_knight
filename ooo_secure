import mysql.connector

db = mysql.connector.connect(
    host="localhost",
    user="root",
    password="Mysql2025!",
    database="security_lab"
)

cursor = db.cursor()

username = input("Username: ")
password = input("Password: ")

query = "SELECT * FROM users WHERE username=%s AND password=SHA2(%s,256)"
values = (username, password)

cursor.execute(query, values)
result = cursor.fetchone()

if result:
    print("Login successful (SECURE).")
else:
    print("Login failed.")

cursor.close()
db.close()

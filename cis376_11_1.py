import os
import mysql.connector
from datetime import datetime
import time

# Load credentials from environment variables
DB_HOST = os.getenv("HRMON_DB_HOST", "localhost")
DB_USER = os.getenv("HRMON_DB_USER", "root")
DB_PASS = os.getenv("HRMON_DB_PASS", "")
DB_NAME = "hrmon"

def send_email_simulated(recipient, subject, message):
    print("\n--- Sending Email ---")
    print(f"To: {recipient}")
    print(f"Subject: {subject}")
    print(f"Message:\n{message}")
    print("----------------------")
    time.sleep(1)

def main():
    conn = mysql.connector.connect(
        host=DB_HOST,
        user=DB_USER,
        password=DB_PASS,
        database=DB_NAME
    )

    cur = conn.cursor(dictionary=True)

    cur.execute("SELECT * FROM email_queue WHERE sent_at IS NULL")
    rows = cur.fetchall()

    print(f"\nFound {len(rows)} queued emails...\n")

    for row in rows:
        send_email_simulated(row['recipient'], row['subject'], row['message'])

        cur.execute(
            "UPDATE email_queue SET sent_at = %s WHERE queue_id = %s",
            (datetime.now(), row['queue_id'])
        )
        conn.commit()

        print(f"Updated queue_id={row['queue_id']} as SENT.")

    print("\nAll queued messages processed.")

    cur.close()
    conn.close()

if __name__ == "__main__":
    main()

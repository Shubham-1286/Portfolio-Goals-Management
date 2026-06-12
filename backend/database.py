import pymysql
import os
from dotenv import load_dotenv

load_dotenv()

def get_db_connection():
    """Get database connection"""
    return pymysql.connect(
        host=os.getenv('DB_HOST'),
        user=os.getenv('DB_USER'),
        password=os.getenv('DB_PASSWORD'),
        database=os.getenv('DB_NAME'),
        port=int(os.getenv('DB_PORT')),
        cursorclass=pymysql.cursors.DictCursor
    )

def init_db():
    """Initialize database and create tables"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Create database if it doesn't exist
            cursor.execute("CREATE DATABASE IF NOT EXISTS portfolio_db")
            cursor.execute("USE portfolio_db")

            # Create tables
            with open('schema.sql', 'r') as f:
                sql = f.read()
                # Split by semicolon and execute each statement
                statements = [stmt.strip() for stmt in sql.split(';') if stmt.strip()]
                for statement in statements:
                    if statement:
                        cursor.execute(statement)

            # Add status column to existing goals table if it doesn't exist
            try:
                cursor.execute("""
                    ALTER TABLE goals 
                    ADD COLUMN status ENUM('active', 'completed', 'failed') DEFAULT 'active'
                """)
                print("✅ Added status column to goals table")
            except Exception as e:
                if "Duplicate column name" in str(e) or "status" in str(e):
                    print("✅ Status column already exists in goals table")
                else:
                    raise

            connection.commit()
            print("Database initialized successfully!")
    finally:
        connection.close()

if __name__ == '__main__':
    init_db()
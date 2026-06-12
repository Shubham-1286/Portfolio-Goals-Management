#!/usr/bin/env python3
"""
Database Setup Script
Run this script to initialize the MySQL database for the Portfolio Management app.
"""

import os
import sys
from database import init_db

def main():
    print("🚀 Setting up Portfolio Management Database...")
    print()

    # Check if .env exists
    if not os.path.exists('.env'):
        print("❌ .env file not found!")
        print("Please create a .env file with your database credentials:")
        print()
        print("DB_HOST=localhost")
        print("DB_USER=root")
        print("DB_PASSWORD=your_password_here")
        print("DB_NAME=portfolio_db")
        print("DB_PORT=3306")
        print()
        sys.exit(1)

    # Load environment variables
    from dotenv import load_dotenv
    load_dotenv()

    # Check required environment variables
    required_vars = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME']
    missing_vars = [var for var in required_vars if not os.getenv(var)]

    if missing_vars:
        print(f"❌ Missing required environment variables: {', '.join(missing_vars)}")
        print("Please update your .env file with the correct database credentials.")
        sys.exit(1)

    print("✅ Environment variables loaded")
    print(f"📍 Database: {os.getenv('DB_NAME')} on {os.getenv('DB_HOST')}")

    try:
        # Initialize database
        init_db()
        print("✅ Database initialized successfully!")
        print()
        print("🎉 Setup complete! You can now run the Flask app:")
        print("   python app_mysql.py")
        print()
        print("📊 Your database now contains:")
        print("   - 7 tables: users, assets, portfolios, transactions, goals, holdings, allocations")
        print("   - Sample assets (AAPL, MSFT, GOOGL)")
        print("   - Ready for user registration and data management")

    except Exception as e:
        print(f"❌ Database setup failed: {e}")
        print()
        print("🔧 Troubleshooting:")
        print("1. Make sure MySQL server is running")
        print("2. Check your database credentials in .env")
        print("3. Ensure the database user has CREATE DATABASE permissions")
        sys.exit(1)

if __name__ == '__main__':
    main()
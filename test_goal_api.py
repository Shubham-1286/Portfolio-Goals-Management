#!/usr/bin/env python3
"""Test script to verify goal API"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'backend'))

from backend.database import get_db_connection
from backend.app_mysql import map_goal

# Test map_goal function
connection = get_db_connection()
try:
    with connection.cursor() as cursor:
        # Get a sample goal
        cursor.execute("SELECT * FROM goals LIMIT 1")
        goal = cursor.fetchone()
        
        if goal:
            print("Sample goal from database:")
            print(goal)
            print("\nMapped goal:")
            mapped = map_goal(goal)
            print(mapped)
            print("\nJSON serializable test:")
            import json
            print(json.dumps(mapped, indent=2))
        else:
            print("No goals found in database")
finally:
    connection.close()

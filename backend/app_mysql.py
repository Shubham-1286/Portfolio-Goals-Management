# Flask Backend with MySQL Database
# Save as: backend/app_mysql.py

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
import os
from datetime import datetime, timedelta
import uuid
import re
from functools import wraps
from database import get_db_connection, init_db

app = Flask(__name__)

# Configuration
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'your-secret-key-change-this')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=30)

# Enable CORS for frontend
CORS(app)

# Initialize JWT
jwt = JWTManager(app)

# Initialize database on startup
init_db()


# ==================== UTILITIES & MIDDLEWARE ====================

def validate_email(email):
    """Validate email format"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

@app.errorhandler(400)
def bad_request(error):
    return jsonify({'success': False, 'error': 'Bad Request', 'message': str(error)}), 400

@app.errorhandler(401)
def unauthorized(error):
    return jsonify({'success': False, 'error': 'Unauthorized', 'message': 'Invalid or missing authentication'}), 401

@app.errorhandler(404)
def not_found(error):
    return jsonify({'success': False, 'error': 'Not Found', 'message': 'The requested resource was not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'success': False, 'error': 'Server Error', 'message': 'An internal server error occurred'}), 500


def generate_id(prefix=''):
    """Generate a short unique string ID for database rows."""
    return f"{prefix}{uuid.uuid4().hex[:12]}"

# ==================== DATABASE HELPERS ====================

def update_holdings(portfolio_id, asset_id, connection):
    """Update or create holdings record after transaction"""
    with connection.cursor() as cursor:
        # Calculate current holdings
        cursor.execute("""
            SELECT
              COALESCE(SUM(CASE WHEN type = 'buy' THEN quantity ELSE 0 END), 0) AS total_buy_qty,
              COALESCE(SUM(CASE WHEN type = 'sell' THEN quantity ELSE 0 END), 0) AS total_sell_qty,
              COALESCE(SUM(CASE WHEN type = 'buy' THEN quantity * price ELSE 0 END), 0) AS total_buy_cost
            FROM transactions
            WHERE portfolio_id = %s AND asset_id = %s
        """, (portfolio_id, asset_id))
        row = cursor.fetchone() or {'total_buy_qty': 0, 'total_sell_qty': 0, 'total_buy_cost': 0}
        
        total_qty = float(row['total_buy_qty']) - float(row['total_sell_qty'])
        total_cost = float(row['total_buy_cost'])
        
        if total_qty > 0:
            average_buy_price = total_cost / float(row['total_buy_qty']) if float(row['total_buy_qty']) > 0 else 0
            cost_basis = total_qty * average_buy_price
            
            # Get current price from assets
            cursor.execute("SELECT current_price FROM assets WHERE id = %s", (asset_id,))
            asset_row = cursor.fetchone()
            current_price = float(asset_row['current_price']) if asset_row and asset_row['current_price'] else 0
            
            current_value = total_qty * current_price
            gain_loss = current_value - cost_basis
            gain_loss_percent = (gain_loss / cost_basis * 100) if cost_basis > 0 else 0
            
            # Upsert holdings
            cursor.execute("""
                INSERT INTO holdings (id, portfolio_id, asset_id, total_quantity, average_buy_price, current_value, cost_basis, gain_loss, gain_loss_percent)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                total_quantity = VALUES(total_quantity),
                average_buy_price = VALUES(average_buy_price),
                current_value = VALUES(current_value),
                cost_basis = VALUES(cost_basis),
                gain_loss = VALUES(gain_loss),
                gain_loss_percent = VALUES(gain_loss_percent),
                last_updated = CURRENT_TIMESTAMP
            """, (
                generate_id(),
                portfolio_id,
                asset_id,
                total_qty,
                average_buy_price,
                current_value,
                cost_basis,
                gain_loss,
                gain_loss_percent
            ))
        else:
            # Delete holdings if no quantity
            cursor.execute("DELETE FROM holdings WHERE portfolio_id = %s AND asset_id = %s", (portfolio_id, asset_id))

def get_user_by_username(username):
    """Get user by username"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT * FROM users WHERE username = %s", (username,))
            return cursor.fetchone()
    finally:
        connection.close()

def get_user_by_id(user_id):
    """Get user by ID"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT id, username, name, email, phone, join_date FROM users WHERE id = %s", (user_id,))
            return cursor.fetchone()
    finally:
        connection.close()

def create_user(user_data):
    """Create a new user"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            user_id = generate_id()
            cursor.execute("""
                INSERT INTO users (id, username, name, email, phone, password_hash)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (
                user_id,
                user_data['username'],
                user_data['name'],
                user_data['email'],
                user_data.get('phone'),
                generate_password_hash(user_data['password'])
            ))
            connection.commit()
            return user_id
    finally:
        connection.close()

# ==================== AUTH ROUTES ====================

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json()

    if not data or not data.get('username') or not data.get('password'):
        return jsonify({'error': 'Missing required fields', 'success': False}), 400

    if not data.get('email') or not validate_email(data['email']):
        return jsonify({'error': 'Invalid email address', 'success': False}), 400

    if len(data.get('password', '')) < 6:
        return jsonify({'error': 'Password must be at least 6 characters', 'success': False}), 400

    if get_user_by_username(data['username']):
        return jsonify({'error': 'Username already exists', 'success': False}), 409

    try:
        user_id = create_user(data)
        user = get_user_by_id(user_id)

        token = create_access_token(identity=user_id)
        return jsonify({
            'success': True,
            'token': token,
            'user': user
        }), 201
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json()

    if not data or not data.get('username') or not data.get('password'):
        return jsonify({'error': 'Missing credentials'}), 400

    user = get_user_by_username(data['username'])
    if not user or not check_password_hash(user['password_hash'], data['password']):
        return jsonify({'error': 'Invalid credentials'}), 401

    token = create_access_token(identity=user['id'])
    user_data = {
        'id': user['id'],
        'username': user['username'],
        'name': user['name'],
        'email': user['email'],
        'phone': user['phone'],
        'joinDate': user['join_date'].isoformat() if user['join_date'] else None
    }

    return jsonify({
        'token': token,
        'user': user_data
    })

@app.route('/api/auth/me', methods=['GET'])
@jwt_required()
def get_current_user():
    user_id = get_jwt_identity()
    user = get_user_by_id(user_id)

    if not user:
        return jsonify({'error': 'User not found'}), 404

    return jsonify({
        'id': user['id'],
        'username': user['username'],
        'name': user['name'],
        'email': user['email'],
        'phone': user['phone'],
        'joinDate': user['join_date'].isoformat() if user['join_date'] else None
    })

# ==================== PORTFOLIO ROUTES ====================

@app.route('/api/portfolios', methods=['GET'])
@jwt_required()
def get_portfolios():
    user_id = get_jwt_identity()
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT * FROM portfolios WHERE user_id = %s ORDER BY created_at DESC", (user_id,))
            portfolios = cursor.fetchall()
            return jsonify(portfolios)
    finally:
        connection.close()

@app.route('/api/portfolios', methods=['POST'])
@jwt_required()
def create_portfolio():
    user_id = get_jwt_identity()
    data = request.get_json()

    if not data or not data.get('name'):
        return jsonify({'error': 'Portfolio name is required'}), 400

    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            portfolio_id = generate_id()
            cursor.execute("""
                INSERT INTO portfolios (id, user_id, name, description, color)
                VALUES (%s, %s, %s, %s, %s)
            """, (
                portfolio_id,
                user_id,
                data['name'],
                data.get('description'),
                data.get('color', '#2563eb')
            ))
            connection.commit()

            cursor.execute("SELECT * FROM portfolios WHERE id = %s", (portfolio_id,))
            portfolio = cursor.fetchone()
            return jsonify(portfolio), 201
    finally:
        connection.close()

# ==================== ASSET ROUTES ====================

def map_asset(row):
    if not row:
        return None
    return {
        'id': row['id'],
        'ticker': row['ticker'],
        'name': row['name'],
        'currentPrice': float(row['current_price']) if row['current_price'] is not None else 0,
        'sector': row.get('sector') or '',
        'dayChange': float(row['day_change']) if row['day_change'] is not None else 0,
        'dayChangePercent': float(row['day_change_percent']) if row['day_change_percent'] is not None else 0,
        'lastUpdated': row['last_updated'].isoformat() if getattr(row['last_updated'], 'isoformat', None) else row['last_updated'],
    }

@app.route('/api/assets', methods=['GET'])
def get_assets():
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT * FROM assets ORDER BY ticker")
            assets = cursor.fetchall()
            return jsonify([map_asset(asset) for asset in assets])
    finally:
        connection.close()

# ==================== TRANSACTION ROUTES ====================

def map_transaction(row):
    if not row:
        return None
    return {
        'id': row['id'],
        'portfolioId': row['portfolio_id'],
        'assetId': row['asset_id'],
        'type': row['type'],
        'quantity': float(row['quantity']) if row['quantity'] is not None else 0,
        'price': float(row['price']) if row['price'] is not None else 0,
        'costBasis': float(row['cost_basis']) if row['cost_basis'] is not None else None,
        'gainLoss': float(row['gain_loss']) if row['gain_loss'] is not None else None,
        'date': row['transaction_date'].isoformat() if getattr(row['transaction_date'], 'isoformat', None) else row['transaction_date'],
        'notes': row.get('notes') or '',
    }

@app.route('/api/transactions', methods=['GET'])
@jwt_required()
def get_transactions():
    user_id = get_jwt_identity()
    portfolio_id = request.args.get('portfolioId')

    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            query = """
                SELECT t.* FROM transactions t
                JOIN portfolios p ON t.portfolio_id = p.id
                WHERE p.user_id = %s
            """
            params = [user_id]

            if portfolio_id:
                query += " AND t.portfolio_id = %s"
                params.append(portfolio_id)

            query += " ORDER BY t.transaction_date DESC, t.created_at DESC"
            cursor.execute(query, tuple(params))
            transactions = cursor.fetchall()
            return jsonify([map_transaction(t) for t in transactions])
    finally:
        connection.close()

@app.route('/api/transactions', methods=['POST'])
@jwt_required()
def create_transaction():
    user_id = get_jwt_identity()
    data = request.get_json()

    required_fields = ['portfolioId', 'assetId', 'type', 'quantity', 'price', 'date']
    if not all(data.get(field) for field in required_fields):
        return jsonify({'error': 'Missing required fields'}), 400

    if data['type'] not in ['buy', 'sell']:
        return jsonify({'error': "Invalid transaction type: must be 'buy' or 'sell'"}), 400

    try:
        quantity = float(data['quantity'])
        price = float(data['price'])
        transaction_date = datetime.strptime(data['date'], '%Y-%m-%d').date()
    except (TypeError, ValueError):
        return jsonify({'error': 'Quantity, price must be valid numbers, and date must be valid'}), 400

    if quantity <= 0:
        return jsonify({'error': 'Quantity must be greater than zero'}), 400
    if price < 0:
        return jsonify({'error': 'Price cannot be negative'}), 400

    # Verify portfolio belongs to user
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT id FROM portfolios WHERE id = %s AND user_id = %s", (data['portfolioId'], user_id))
            if not cursor.fetchone():
                return jsonify({'error': 'Portfolio not found'}), 404

            if data['type'] == 'sell':
                cursor.execute("""
                    SELECT
                      COALESCE(SUM(CASE WHEN type = 'buy' THEN quantity ELSE 0 END), 0) AS total_buy_qty,
                      COALESCE(SUM(CASE WHEN type = 'sell' THEN quantity ELSE 0 END), 0) AS total_sell_qty,
                      COALESCE(SUM(CASE WHEN type = 'buy' THEN quantity * price ELSE 0 END), 0) AS total_buy_cost
                    FROM transactions
                    WHERE portfolio_id = %s AND asset_id = %s
                """, (data['portfolioId'], data['assetId']))
                row = cursor.fetchone() or {'total_buy_qty': 0, 'total_sell_qty': 0, 'total_buy_cost': 0}
                available = float(row['total_buy_qty']) - float(row['total_sell_qty'])
                total_buy_cost = float(row['total_buy_cost'])

                if quantity > available:
                    return jsonify({'error': 'Not enough holdings to sell'}), 400

                # Calculate cost basis for this sell (average cost method)
                current_qty = available
                current_cost = total_buy_cost - (float(row['total_sell_qty']) * (total_buy_cost / float(row['total_buy_qty']) if float(row['total_buy_qty']) > 0 else 0))
                # Actually, since sells don't have cost_basis stored, the current average is total_buy_cost / total_buy_qty
                if current_qty > 0:
                    average_cost = total_buy_cost / float(row['total_buy_qty'])
                    cost_basis = quantity * average_cost
                    gain_loss = (price - average_cost) * quantity
                else:
                    cost_basis = 0
                    gain_loss = 0
            else:
                cost_basis = None
                gain_loss = None

            transaction_id = generate_id()
            cursor.execute("""
                INSERT INTO transactions (id, portfolio_id, asset_id, type, quantity, price, cost_basis, gain_loss, transaction_date, notes)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """, (
                transaction_id,
                data['portfolioId'],
                data['assetId'],
                data['type'],
                quantity,
                price,
                cost_basis,
                gain_loss,
                transaction_date,
                data.get('notes')
            ))
            connection.commit()

            cursor.execute("SELECT * FROM transactions WHERE id = %s", (transaction_id,))
            transaction = cursor.fetchone()
            
            # Update holdings
            update_holdings(data['portfolioId'], data['assetId'], connection)
            connection.commit()
            
            return jsonify(map_transaction(transaction)), 201
    finally:
        connection.close()

# ==================== GOAL ROUTES ====================

def map_goal(row):
    """Convert goal row to camelCase JSON"""
    if not row:
        return None
    
    def to_iso_string(val):
        """Safely convert datetime to ISO string"""
        if val is None:
            return None
        if isinstance(val, str):
            return val
        if hasattr(val, 'isoformat'):
            return val.isoformat()
        return str(val)
    
    return {
        'id': row['id'],
        'userId': row['user_id'],
        'name': row['name'],
        'targetAmount': float(row['target_amount']) if row['target_amount'] else 0,
        'targetDate': to_iso_string(row['target_date']),
        'description': row.get('description') or '',
        'color': row.get('color') or '#2563eb',
        'icon': row.get('icon') or '🎯',
        'status': row.get('status') or 'active',
        'createdAt': to_iso_string(row.get('created_at')),
        'updatedAt': to_iso_string(row.get('updated_at')),
    }

@app.route('/api/goals', methods=['GET'])
@jwt_required()
def get_goals():
    user_id = get_jwt_identity()
    status = request.args.get('status')
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            query = "SELECT * FROM goals WHERE user_id = %s"
            params = [user_id]
            
            if status and status in ['active', 'completed', 'failed']:
                query += " AND status = %s"
                params.append(status)
            
            query += " ORDER BY target_date ASC"
            cursor.execute(query, tuple(params))
            goals = cursor.fetchall()
            return jsonify([map_goal(g) for g in goals])
    finally:
        connection.close()

@app.route('/api/goals', methods=['POST'])
@jwt_required()
def create_goal():
    user_id = get_jwt_identity()
    data = request.get_json()

    # Validation
    if not data or not data.get('name'):
           return jsonify({'error': 'Goal name is required'}), 400
    
    if not data.get('targetAmount'):
           return jsonify({'error': 'Target amount is required'}), 400
    
    if not data.get('targetDate'):
           return jsonify({'error': 'Target date is required'}), 400
    
    try:
        target_amount = float(data['targetAmount'])
        if target_amount <= 0:
            return jsonify({'error': 'Target amount must be greater than zero'}), 400
    except ValueError:
        return jsonify({'error': 'Invalid target amount'}), 400

    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            goal_id = generate_id()
            cursor.execute("""
                INSERT INTO goals (id, user_id, name, target_amount, target_date, description, color, icon, status)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """, (
                goal_id,
                user_id,
                data['name'].strip(),
                target_amount,
                data['targetDate'],
                data.get('description', '').strip() if data.get('description') else '',
                data.get('color', '#2563eb'),
                data.get('icon', '🎯'),
                'active'
            ))
            connection.commit()

            cursor.execute("SELECT * FROM goals WHERE id = %s", (goal_id,))
            goal = cursor.fetchone()
            return jsonify(map_goal(goal)), 201
    except Exception as e:
        print(f"Goal creation error: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': f'Failed to create goal: {str(e)}'}), 500
    finally:
        connection.close()

@app.route('/api/goals/<goal_id>', methods=['GET'])
@jwt_required()
def get_goal(goal_id):
    user_id = get_jwt_identity()
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT g.* FROM goals g WHERE g.id = %s AND g.user_id = %s", (goal_id, user_id))
            goal = cursor.fetchone()
            
            if not goal:
                return jsonify({'error': 'Goal not found'}), 404
            
            return jsonify(map_goal(goal))
    finally:
        connection.close()

@app.route('/api/goals/<goal_id>', methods=['PUT'])
@jwt_required()
def update_goal(goal_id):
    user_id = get_jwt_identity()
    data = request.get_json()
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Verify ownership
            cursor.execute("SELECT id FROM goals WHERE id = %s AND user_id = %s", (goal_id, user_id))
            if not cursor.fetchone():
                return jsonify({'error': 'Goal not found'}), 404
            
            # Build update query
            updates = []
            params = []
            
            if 'name' in data and data['name']:
                updates.append("name = %s")
                params.append(data['name'].strip())
            
            if 'description' in data:
                updates.append("description = %s")
                params.append(data.get('description', '').strip())
            
            if 'targetAmount' in data:
                try:
                    target_amount = float(data['targetAmount'])
                    if target_amount <= 0:
                        return jsonify({'error': 'Target amount must be greater than zero'}), 400
                    updates.append("target_amount = %s")
                    params.append(target_amount)
                except ValueError:
                    return jsonify({'error': 'Invalid target amount'}), 400
            
            if 'targetDate' in data and data['targetDate']:
                updates.append("target_date = %s")
                params.append(data['targetDate'])
            
            if 'color' in data:
                updates.append("color = %s")
                params.append(data['color'])
            
            if 'icon' in data:
                updates.append("icon = %s")
                params.append(data['icon'])
            
            if 'status' in data and data['status'] in ['active', 'completed', 'failed']:
                updates.append("status = %s")
                params.append(data['status'])
            
            if not updates:
                return jsonify({'error': 'No fields to update'}), 400
            
            updates.append("updated_at = CURRENT_TIMESTAMP")
            params.append(goal_id)
            
            query = f"UPDATE goals SET {', '.join(updates)} WHERE id = %s"
            cursor.execute(query, tuple(params))
            connection.commit()
            
            cursor.execute("SELECT * FROM goals WHERE id = %s", (goal_id,))
            goal = cursor.fetchone()
            return jsonify(map_goal(goal))
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500
    finally:
        connection.close()

@app.route('/api/goals/<goal_id>', methods=['DELETE'])
@jwt_required()
def delete_goal(goal_id):
    user_id = get_jwt_identity()
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Verify ownership
            cursor.execute("SELECT id FROM goals WHERE id = %s AND user_id = %s", (goal_id, user_id))
            if not cursor.fetchone():
                return jsonify({'error': 'Goal not found'}), 404
            
            # Delete all allocations for this goal first
            cursor.execute("DELETE FROM allocations WHERE goal_id = %s", (goal_id,))
            
            # Delete the goal
            cursor.execute("DELETE FROM goals WHERE id = %s", (goal_id,))
            connection.commit()
            
            return jsonify({'message': 'Goal deleted successfully'})
    finally:
        connection.close()

@app.route('/api/goals/<goal_id>/status', methods=['PUT'])
@jwt_required()
def update_goal_status(goal_id):
    """Update goal status (active/completed/failed)"""
    user_id = get_jwt_identity()
    data = request.get_json()
    
    if not data or 'status' not in data or data['status'] not in ['active', 'completed', 'failed']:
        return jsonify({'error': 'Invalid status'}), 400
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT id FROM goals WHERE id = %s AND user_id = %s", (goal_id, user_id))
            if not cursor.fetchone():
                return jsonify({'error': 'Goal not found'}), 404
            
            cursor.execute(
                "UPDATE goals SET status = %s, updated_at = CURRENT_TIMESTAMP WHERE id = %s",
                (data['status'], goal_id)
            )
            connection.commit()
            
            cursor.execute("SELECT * FROM goals WHERE id = %s", (goal_id,))
            goal = cursor.fetchone()
            return jsonify(map_goal(goal))
    finally:
        connection.close()

# ==================== ALLOCATION ROUTES ====================

def resolve_holding_reference(cursor, user_id, holding_ref):
    """Resolve a holding reference from either DB id or composite portfolioId_assetId."""
    cursor.execute("""
        SELECT h.id, h.portfolio_id, h.asset_id
        FROM holdings h
        JOIN portfolios p ON h.portfolio_id = p.id
        WHERE h.id = %s AND p.user_id = %s
    """, (holding_ref, user_id))
    holding = cursor.fetchone()
    if holding:
        return holding

    if '_' in holding_ref:
        portfolio_id, asset_id = holding_ref.split('_', 1)
        cursor.execute("""
            SELECT h.id, h.portfolio_id, h.asset_id
            FROM holdings h
            JOIN portfolios p ON h.portfolio_id = p.id
            WHERE h.portfolio_id = %s AND h.asset_id = %s AND p.user_id = %s
        """, (portfolio_id, asset_id, user_id))
        return cursor.fetchone()

    return None


def map_allocation(row):
    if not row:
        return None
    holding_key = None
    if row.get('portfolio_id') and row.get('asset_id'):
        holding_key = f"{row['portfolio_id']}_{row['asset_id']}"
    return {
        'id': row['id'],
        'holdingId': holding_key or row.get('holding_id'),
        'goalId': row['goal_id'],
        'percentage': float(row['percentage']) if row['percentage'] is not None else 0,
        'createdAt': row['created_at'].isoformat() if getattr(row.get('created_at'), 'isoformat', None) else row.get('created_at'),
        'updatedAt': row['updated_at'].isoformat() if getattr(row.get('updated_at'), 'isoformat', None) else row.get('updated_at'),
    }

@app.route('/api/allocations', methods=['GET'])
@jwt_required()
def get_allocations():
    user_id = get_jwt_identity()
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT
                    a.id,
                    a.holding_id,
                    a.goal_id,
                    a.percentage,
                    a.created_at,
                    a.updated_at,
                    h.portfolio_id,
                    h.asset_id
                FROM allocations a
                JOIN holdings h ON a.holding_id = h.id
                JOIN portfolios p ON h.portfolio_id = p.id
                WHERE p.user_id = %s
            """, (user_id,))
            allocations = cursor.fetchall()
            return jsonify([map_allocation(a) for a in allocations])
    finally:
        connection.close()

@app.route('/api/allocations', methods=['POST'])
@jwt_required()
def create_allocation():
    user_id = get_jwt_identity()
    data = request.get_json()

    required_fields = ['holdingId', 'goalId', 'percentage']
    if not all(data.get(field) for field in required_fields):
        return jsonify({'error': 'Missing required fields'}), 400

    # Verify ownership
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            holding = resolve_holding_reference(cursor, user_id, data['holdingId'])
            if not holding:
                return jsonify({'error': 'Holding not found'}), 404

            cursor.execute("SELECT id FROM goals WHERE id = %s AND user_id = %s", (data['goalId'], user_id))
            if not cursor.fetchone():
                return jsonify({'error': 'Goal not found'}), 404

            allocation_id = generate_id()
            cursor.execute("""
                INSERT INTO allocations (id, holding_id, goal_id, percentage)
                VALUES (%s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE percentage = VALUES(percentage)
            """, (
                allocation_id,
                holding['id'],
                data['goalId'],
                data['percentage']
            ))
            connection.commit()

            cursor.execute("""
                SELECT
                    a.id,
                    a.holding_id,
                    a.goal_id,
                    a.percentage,
                    a.created_at,
                    a.updated_at,
                    h.portfolio_id,
                    h.asset_id
                FROM allocations a
                JOIN holdings h ON a.holding_id = h.id
                WHERE a.holding_id = %s AND a.goal_id = %s
            """, (holding['id'], data['goalId']))
            allocation = cursor.fetchone()
            return jsonify(map_allocation(allocation)), 201
    finally:
        connection.close()

@app.route('/api/allocations/<allocation_id>', methods=['PUT'])
@jwt_required()
def update_allocation(allocation_id):
    user_id = get_jwt_identity()
    data = request.get_json()

    if 'percentage' not in data:
        return jsonify({'error': 'Percentage is required'}), 400

    try:
        percentage = float(data['percentage'])
        if percentage < 0 or percentage > 100:
            return jsonify({'error': 'Percentage must be between 0 and 100'}), 400
    except (TypeError, ValueError):
        return jsonify({'error': 'Percentage must be a valid number'}), 400

    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Verify ownership
            cursor.execute("""
                SELECT a.id FROM allocations a
                JOIN holdings h ON a.holding_id = h.id
                JOIN portfolios p ON h.portfolio_id = p.id
                WHERE a.id = %s AND p.user_id = %s
            """, (allocation_id, user_id))
            if not cursor.fetchone():
                return jsonify({'error': 'Allocation not found'}), 404

            cursor.execute("""
                UPDATE allocations SET percentage = %s, updated_at = CURRENT_TIMESTAMP
                WHERE id = %s
            """, (percentage, allocation_id))
            connection.commit()

            cursor.execute("""
                SELECT
                    a.id,
                    a.holding_id,
                    a.goal_id,
                    a.percentage,
                    a.created_at,
                    a.updated_at,
                    h.portfolio_id,
                    h.asset_id
                FROM allocations a
                JOIN holdings h ON a.holding_id = h.id
                WHERE a.id = %s
            """, (allocation_id,))
            allocation = cursor.fetchone()
            return jsonify(map_allocation(allocation))
    finally:
        connection.close()

# ==================== ANALYTICS ROUTES ====================

@app.route('/api/analytics/portfolio-performance', methods=['GET'])
@jwt_required()
def get_portfolio_performance():
    """Get performance metrics for all portfolios"""
    user_id = get_jwt_identity()
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT 
                    p.id, p.name,
                    COUNT(DISTINCT t.id) as transaction_count,
                    COALESCE(SUM(h.current_value), 0) as current_value,
                    COALESCE(SUM(h.cost_basis), 0) as cost_basis,
                    COALESCE(SUM(h.gain_loss), 0) as gain_loss
                FROM portfolios p
                LEFT JOIN transactions t ON p.id = t.portfolio_id
                LEFT JOIN holdings h ON p.id = h.portfolio_id
                WHERE p.user_id = %s
                GROUP BY p.id, p.name
            """, (user_id,))
            results = cursor.fetchall()
            
            performance = []
            for r in results:
                cost = float(r['cost_basis']) if r['cost_basis'] else 0
                gain = float(r['gain_loss']) if r['gain_loss'] else 0
                performance.append({
                    'portfolioId': r['id'],
                    'portfolioName': r['name'],
                    'transactionCount': r['transaction_count'] or 0,
                    'currentValue': float(r['current_value']) if r['current_value'] else 0,
                    'costBasis': cost,
                    'gainLoss': gain,
                    'gainLossPercent': (gain / cost * 100) if cost > 0 else 0,
                })
            
            return jsonify({'success': True, 'data': performance})
    finally:
        connection.close()

@app.route('/api/analytics/top-assets', methods=['GET'])
@jwt_required()
def get_top_assets():
    """Get top performing assets by gain/loss percentage"""
    user_id = get_jwt_identity()
    limit = request.args.get('limit', 10, type=int)
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT 
                    a.ticker, a.name, a.sector,
                    h.gain_loss, h.gain_loss_percent, h.current_value, h.total_quantity
                FROM holdings h
                JOIN assets a ON h.asset_id = a.id
                JOIN portfolios p ON h.portfolio_id = p.id
                WHERE p.user_id = %s AND h.gain_loss_percent IS NOT NULL
                ORDER BY h.gain_loss_percent DESC
                LIMIT %s
            """, (user_id, limit))
            results = cursor.fetchall()
            
            assets = []
            for r in results:
                assets.append({
                    'ticker': r['ticker'],
                    'name': r['name'],
                    'sector': r['sector'],
                    'gainLoss': float(r['gain_loss']) if r['gain_loss'] else 0,
                    'gainLossPercent': float(r['gain_loss_percent']) if r['gain_loss_percent'] else 0,
                    'currentValue': float(r['current_value']) if r['current_value'] else 0,
                    'quantity': float(r['total_quantity']) if r['total_quantity'] else 0,
                })
            
            return jsonify({'success': True, 'data': assets})
    finally:
        connection.close()

@app.route('/api/analytics/sector-allocation', methods=['GET'])
@jwt_required()
def get_sector_allocation():
    """Get portfolio allocation by sector"""
    user_id = get_jwt_identity()
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT 
                    COALESCE(a.sector, 'Other') as sector,
                    SUM(h.total_quantity) as total_quantity,
                    COALESCE(SUM(h.current_value), 0) as total_value,
                    COUNT(DISTINCT a.id) as asset_count
                FROM holdings h
                JOIN assets a ON h.asset_id = a.id
                JOIN portfolios p ON h.portfolio_id = p.id
                WHERE p.user_id = %s
                GROUP BY COALESCE(a.sector, 'Other')
                ORDER BY total_value DESC
            """, (user_id,))
            results = cursor.fetchall()
            
            total_value = sum(float(r['total_value']) if r['total_value'] else 0 for r in results)
            
            allocation = []
            for r in results:
                value = float(r['total_value']) if r['total_value'] else 0
                allocation.append({
                    'sector': r['sector'],
                    'quantity': float(r['total_quantity']) if r['total_quantity'] else 0,
                    'value': value,
                    'percentage': (value / total_value * 100) if total_value > 0 else 0,
                    'assetCount': r['asset_count'] or 0,
                })
            
            return jsonify({'success': True, 'data': allocation, 'totalValue': total_value})
    finally:
        connection.close()

# ==================== EXPORT ROUTES ====================

@app.route('/api/export/transactions-csv', methods=['GET'])
@jwt_required()
def export_transactions_csv():
    """Export transactions as downloadable data"""
    user_id = get_jwt_identity()
    portfolio_id = request.args.get('portfolioId')
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            query = """
                SELECT t.*, a.ticker, p.name as portfolio_name FROM transactions t
                JOIN portfolios p ON t.portfolio_id = p.id
                JOIN assets a ON t.asset_id = a.id
                WHERE p.user_id = %s
            """
            params = [user_id]
            
            if portfolio_id:
                query += " AND t.portfolio_id = %s"
                params.append(portfolio_id)
            
            query += " ORDER BY t.transaction_date DESC"
            cursor.execute(query, tuple(params))
            transactions = cursor.fetchall()
            
            export_data = []
            for t in transactions:
                export_data.append({
                    'date': t['transaction_date'].isoformat() if t['transaction_date'] else '',
                    'portfolio': t['portfolio_name'],
                    'ticker': t['ticker'],
                    'type': t['type'].upper(),
                    'quantity': float(t['quantity']),
                    'price': float(t['price']),
                    'total': float(t['quantity']) * float(t['price']),
                    'costBasis': float(t['cost_basis']) if t['cost_basis'] else '',
                    'gainLoss': float(t['gain_loss']) if t['gain_loss'] else '',
                    'notes': t.get('notes', ''),
                })
            
            return jsonify({
                'success': True,
                'exportDate': datetime.now().isoformat(),
                'count': len(export_data),
                'data': export_data
            })
    finally:
        connection.close()

# ==================== ADVANCED SEARCH ====================

@app.route('/api/transactions/advanced-search', methods=['GET'])
@jwt_required()
def advanced_search_transactions():
    """Search and filter transactions with multiple criteria"""
    user_id = get_jwt_identity()
    ticker = request.args.get('ticker', '').strip()
    tx_type = request.args.get('type')
    min_date = request.args.get('minDate')
    max_date = request.args.get('maxDate')
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            sql = """
                SELECT t.* FROM transactions t
                JOIN portfolios p ON t.portfolio_id = p.id
                JOIN assets a ON t.asset_id = a.id
                WHERE p.user_id = %s
            """
            params = [user_id]
            
            if ticker:
                sql += " AND a.ticker = %s"
                params.append(ticker.upper())
            
            if tx_type and tx_type in ['buy', 'sell']:
                sql += " AND t.type = %s"
                params.append(tx_type)
            
            if min_date:
                sql += " AND t.transaction_date >= %s"
                params.append(min_date)
            
            if max_date:
                sql += " AND t.transaction_date <= %s"
                params.append(max_date)
            
            sql += " ORDER BY t.transaction_date DESC LIMIT 1000"
            cursor.execute(sql, tuple(params))
            transactions = cursor.fetchall()
            
            return jsonify({
                'success': True,
                'count': len(transactions),
                'data': [map_transaction(t) for t in transactions]
            })
    finally:
        connection.close()

# ==================== RUN ====================

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
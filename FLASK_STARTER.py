# Minimal Flask Backend Example
# Save as: backend/app.py

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
import os
from datetime import datetime, timedelta

app = Flask(__name__)

# Configuration
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'your-secret-key-change-this')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=30)

# Enable CORS for frontend
CORS(app)

# Initialize JWT
jwt = JWTManager(app)

# ==================== MOCK DATA (Replace with DB) ====================
# In production, use SQLAlchemy with MySQL

USERS = {}
PORTFOLIOS = {}
TRANSACTIONS = {}
GOALS = {}
ALLOCATIONS = {}
ASSETS = {
    'a1': {'id': 'a1', 'ticker': 'AAPL', 'name': 'Apple Inc.', 'currentPrice': 215.45, 'sector': 'Technology', 'dayChange': 2.34, 'dayChangePercent': 1.10},
    'a2': {'id': 'a2', 'ticker': 'MSFT', 'name': 'Microsoft Corp.', 'currentPrice': 398.72, 'sector': 'Technology', 'dayChange': -1.24, 'dayChangePercent': -0.31},
    'a3': {'id': 'a3', 'ticker': 'GOOGL', 'name': 'Alphabet Inc.', 'currentPrice': 185.30, 'sector': 'Technology', 'dayChange': 0.87, 'dayChangePercent': 0.47},
}

# ==================== AUTH ROUTES ====================

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json()
    
    if not data or not data.get('username') or not data.get('password'):
        return jsonify({'error': 'Missing required fields'}), 400
    
    if data['username'] in USERS:
        return jsonify({'error': 'User already exists'}), 409
    
    user_id = f"u{len(USERS) + 1}"
    USERS[data['username']] = {
        'id': user_id,
        'username': data['username'],
        'name': data.get('name', ''),
        'email': data.get('email', ''),
        'phone': data.get('phone', ''),
        'password_hash': generate_password_hash(data['password']),
        'joinDate': datetime.now().strftime('%Y-%m-%d'),
    }
    
    user = USERS[data['username']]
    token = create_access_token(identity=user['id'])
    
    return jsonify({
        'token': token,
        'user': {k: v for k, v in user.items() if k != 'password_hash'}
    }), 201


@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json()
    
    if not data or not data.get('username') or not data.get('password'):
        return jsonify({'error': 'Missing username or password'}), 400
    
    user = USERS.get(data['username'])
    if not user or not check_password_hash(user['password_hash'], data['password']):
        return jsonify({'error': 'Invalid credentials'}), 401
    
    token = create_access_token(identity=user['id'])
    
    return jsonify({
        'token': token,
        'user': {k: v for k, v in user.items() if k != 'password_hash'}
    })


@app.route('/api/auth/me', methods=['GET'])
@jwt_required()
def get_current_user():
    user_id = get_jwt_identity()
    for user in USERS.values():
        if user['id'] == user_id:
            return jsonify({k: v for k, v in user.items() if k != 'password_hash'})
    return jsonify({'error': 'User not found'}), 404


# ==================== PORTFOLIO ROUTES ====================

@app.route('/api/portfolios', methods=['GET'])
@jwt_required()
def get_portfolios():
    user_id = get_jwt_identity()
    user_portfolios = [p for p in PORTFOLIOS.values() if p.get('userId') == user_id]
    return jsonify(user_portfolios)


@app.route('/api/portfolios', methods=['POST'])
@jwt_required()
def create_portfolio():
    user_id = get_jwt_identity()
    data = request.get_json()
    
    if not data.get('name'):
        return jsonify({'error': 'Portfolio name is required'}), 400
    
    portfolio_id = f"p{len(PORTFOLIOS) + 1}"
    portfolio = {
        'id': portfolio_id,
        'userId': user_id,
        'name': data['name'],
        'description': data.get('description', ''),
        'color': data.get('color', '#2563eb'),
        'createdAt': datetime.now().strftime('%Y-%m-%d'),
    }
    
    PORTFOLIOS[portfolio_id] = portfolio
    return jsonify(portfolio), 201


@app.route('/api/portfolios/<portfolio_id>', methods=['GET'])
@jwt_required()
def get_portfolio(portfolio_id):
    portfolio = PORTFOLIOS.get(portfolio_id)
    if not portfolio:
        return jsonify({'error': 'Portfolio not found'}), 404
    return jsonify(portfolio)


@app.route('/api/portfolios/<portfolio_id>/holdings', methods=['GET'])
@jwt_required()
def get_portfolio_holdings(portfolio_id):
    portfolio = PORTFOLIOS.get(portfolio_id)
    if not portfolio:
        return jsonify({'error': 'Portfolio not found'}), 404
    
    # Get all transactions for this portfolio and compute holdings
    portfolio_transactions = [t for t in TRANSACTIONS.values() if t['portfolioId'] == portfolio_id]
    
    holdings_map = {}
    for t in portfolio_transactions:
        holding_id = f"{portfolio_id}_{t['assetId']}"
        if holding_id not in holdings_map:
            holdings_map[holding_id] = {
                'id': holding_id,
                'portfolioId': portfolio_id,
                'assetId': t['assetId'],
                'buyQty': 0,
                'buyValue': 0,
                'sellQty': 0,
            }
        
        h = holdings_map[holding_id]
        if t['type'] == 'buy':
            h['buyQty'] += t['quantity']
            h['buyValue'] += t['quantity'] * t['price']
        else:
            h['sellQty'] += t['quantity']
    
    # Convert to final holdings
    holdings = []
    for h in holdings_map.values():
        netQty = h['buyQty'] - h['sellQty']
        if netQty <= 0:
            continue
        
        asset = ASSETS.get(h['assetId'])
        if not asset:
            continue
        
        avgBuyPrice = h['buyValue'] / h['buyQty'] if h['buyQty'] > 0 else 0
        currentValue = netQty * asset['currentPrice']
        costBasis = netQty * avgBuyPrice
        
        holdings.append({
            'id': h['id'],
            'portfolioId': portfolio_id,
            'asset': asset,
            'totalQuantity': netQty,
            'averageBuyPrice': avgBuyPrice,
            'currentValue': currentValue,
            'costBasis': costBasis,
            'gainLoss': currentValue - costBasis,
            'gainLossPercent': ((currentValue - costBasis) / costBasis * 100) if costBasis > 0 else 0,
        })
    
    return jsonify(holdings)


# ==================== TRANSACTION ROUTES ====================

@app.route('/api/transactions', methods=['GET'])
@jwt_required()
def get_transactions():
    portfolio_id = request.args.get('portfolioId')
    if portfolio_id:
        txns = [t for t in TRANSACTIONS.values() if t['portfolioId'] == portfolio_id]
    else:
        txns = list(TRANSACTIONS.values())
    return jsonify(txns)


@app.route('/api/transactions', methods=['POST'])
@jwt_required()
def create_transaction():
    data = request.get_json()
    
    required = ['portfolioId', 'assetId', 'type', 'quantity', 'price', 'date']
    if not all(data.get(k) for k in required):
        return jsonify({'error': 'Missing required fields'}), 400
    
    transaction_id = f"t{len(TRANSACTIONS) + 1}"
    transaction = {
        'id': transaction_id,
        'portfolioId': data['portfolioId'],
        'assetId': data['assetId'],
        'type': data['type'],
        'quantity': float(data['quantity']),
        'price': float(data['price']),
        'date': data['date'],
        'notes': data.get('notes', ''),
    }
    
    TRANSACTIONS[transaction_id] = transaction
    return jsonify(transaction), 201


# ==================== GOALS ROUTES ====================

@app.route('/api/goals', methods=['GET'])
@jwt_required()
def get_goals():
    user_id = get_jwt_identity()
    user_goals = [g for g in GOALS.values() if g.get('userId') == user_id]
    return jsonify(sorted(user_goals, key=lambda x: x.get('createdAt', ''), reverse=True))


@app.route('/api/goals', methods=['POST'])
@jwt_required()
def create_goal():
    user_id = get_jwt_identity()
    data = request.get_json()
    
    required = ['name', 'targetAmount', 'targetDate']
    if not all(data.get(k) for k in required):
        return jsonify({'error': 'Missing required fields'}), 400
    
    goal_id = f"g{len(GOALS) + 1}"
    goal = {
        'id': goal_id,
        'userId': user_id,
        'name': data['name'],
        'targetAmount': float(data['targetAmount']),
        'targetDate': data['targetDate'],
        'description': data.get('description', ''),
        'color': data.get('color', '#2563eb'),
        'icon': data.get('icon', '📈'),
        'createdAt': datetime.now().isoformat(),
    }
    
    GOALS[goal_id] = goal
    return jsonify(goal), 201


# ==================== ASSETS ROUTES ====================

@app.route('/api/assets', methods=['GET'])
def get_assets():
    return jsonify(list(ASSETS.values()))


@app.route('/api/assets/search', methods=['GET'])
def search_assets():
    query = request.args.get('q', '').lower()
    filtered = [
        a for a in ASSETS.values()
        if query in a['ticker'].lower() or query in a['name'].lower()
    ]
    return jsonify(filtered)


# ==================== ALLOCATIONS ROUTES ====================

@app.route('/api/allocations', methods=['GET'])
@jwt_required()
def get_allocations():
    return jsonify(list(ALLOCATIONS.values()))


@app.route('/api/allocations', methods=['POST'])
@jwt_required()
def create_allocation():
    data = request.get_json()
    
    if not data.get('holdingId') or not data.get('goalId'):
        return jsonify({'error': 'Missing required fields'}), 400
    
    allocation_id = f"al{len(ALLOCATIONS) + 1}"
    allocation = {
        'id': allocation_id,
        'holdingId': data['holdingId'],
        'goalId': data['goalId'],
        'percentage': float(data['percentage']),
    }
    
    ALLOCATIONS[allocation_id] = allocation
    return jsonify(allocation), 201


# ==================== ERROR HANDLERS ====================

@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint not found'}), 404


@app.errorhandler(500)
def server_error(error):
    return jsonify({'error': 'Internal server error'}), 500


# ==================== RUN ====================

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)

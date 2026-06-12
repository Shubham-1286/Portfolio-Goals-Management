-- Users table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(50) PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20),
  password_hash VARCHAR(255) NOT NULL,
  join_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_username (username),
  INDEX idx_email (email)
);

-- Assets (static/reference data)
CREATE TABLE IF NOT EXISTS assets (
  id VARCHAR(50) PRIMARY KEY,
  ticker VARCHAR(10) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  current_price DECIMAL(10, 2) NOT NULL,
  sector VARCHAR(100),
  day_change DECIMAL(10, 2),
  day_change_percent DECIMAL(5, 2),
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_ticker (ticker)
);

-- Portfolios
CREATE TABLE IF NOT EXISTS portfolios (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  color VARCHAR(7),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id)
);

-- Transactions
CREATE TABLE IF NOT EXISTS transactions (
  id VARCHAR(50) PRIMARY KEY,
  portfolio_id VARCHAR(50) NOT NULL,
  asset_id VARCHAR(50) NOT NULL,
  type ENUM('buy', 'sell') NOT NULL,
  quantity DECIMAL(10, 4) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  cost_basis DECIMAL(10, 2),
  gain_loss DECIMAL(10, 2),
  transaction_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
  FOREIGN KEY (asset_id) REFERENCES assets(id),
  INDEX idx_portfolio_id (portfolio_id),
  INDEX idx_asset_id (asset_id),
  INDEX idx_date (transaction_date)
);

-- Goals
CREATE TABLE IF NOT EXISTS goals (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  target_amount DECIMAL(12, 2) NOT NULL,
  target_date DATE NOT NULL,
  description TEXT,
  color VARCHAR(7),
  icon VARCHAR(10),
  status ENUM('active', 'completed', 'failed') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
);

-- Holdings (derived from transactions, but can cache here)
CREATE TABLE IF NOT EXISTS holdings (
  id VARCHAR(50) PRIMARY KEY,
  portfolio_id VARCHAR(50) NOT NULL,
  asset_id VARCHAR(50) NOT NULL,
  total_quantity DECIMAL(10, 4) NOT NULL,
  average_buy_price DECIMAL(10, 2) NOT NULL,
  current_value DECIMAL(12, 2) NOT NULL,
  cost_basis DECIMAL(12, 2) NOT NULL,
  gain_loss DECIMAL(12, 2),
  gain_loss_percent DECIMAL(5, 2),
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
  FOREIGN KEY (asset_id) REFERENCES assets(id),
  UNIQUE KEY unique_holding (portfolio_id, asset_id),
  INDEX idx_portfolio_id (portfolio_id)
);

-- Allocations
CREATE TABLE IF NOT EXISTS allocations (
  id VARCHAR(50) PRIMARY KEY,
  holding_id VARCHAR(50) NOT NULL,
  goal_id VARCHAR(50) NOT NULL,
  percentage DECIMAL(5, 2) NOT NULL CHECK (percentage >= 0 AND percentage <= 100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (holding_id) REFERENCES holdings(id) ON DELETE CASCADE,
  FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE,
  UNIQUE KEY unique_allocation (holding_id, goal_id),
  INDEX idx_goal_id (goal_id)
);

-- Insert sample assets
INSERT IGNORE INTO assets (id, ticker, name, current_price, sector, day_change, day_change_percent) VALUES
  -- Technology & Communications
  ('a1', 'AAPL', 'Apple Inc.', 215.45, 'Technology', 2.34, 1.10),
  ('a2', 'MSFT', 'Microsoft Corp.', 398.72, 'Technology', -1.24, -0.31),
  ('a3', 'GOOGL', 'Alphabet Inc.', 185.30, 'Technology', 0.87, 0.47),
  ('a4', 'NVDA', 'NVIDIA Corporation', 118.25, 'Technology', 4.50, 3.96),
  ('a5', 'META', 'Meta Platforms Inc.', 504.10, 'Communication Services', -5.30, -1.04),
  
  -- Consumer Cyclical & Defensive
  ('a6', 'AMZN', 'Amazon.com Inc.', 189.50, 'Consumer Cyclical', 3.20, 1.72),
  ('a7', 'TSLA', 'Tesla Inc.', 198.45, 'Consumer Cyclical', -2.10, -1.05),
  ('a8', 'WMT', 'Walmart Inc.', 65.20, 'Consumer Defensive', 0.30, 0.46),
  ('a9', 'PG', 'Procter & Gamble Co.', 165.80, 'Consumer Defensive', -0.20, -0.12),
  
  -- Financials
  ('a10', 'BRK.B', 'Berkshire Hathaway Inc.', 410.20, 'Financials', 1.15, 0.28),
  ('a11', 'JPM', 'JPMorgan Chase & Co.', 205.10, 'Financials', 0.50, 0.24),
  ('a12', 'V', 'Visa Inc.', 275.90, 'Financials', 1.80, 0.66),
  
  -- Healthcare
  ('a13', 'JNJ', 'Johnson & Johnson', 148.50, 'Healthcare', -0.75, -0.50),
  ('a14', 'UNH', 'UnitedHealth Group', 510.30, 'Healthcare', 2.40, 0.47),
  
  -- Energy & Industrials
  ('a15', 'XOM', 'Exxon Mobil Corporation', 112.40, 'Energy', 1.50, 1.35),
  ('a16', 'CAT', 'Caterpillar Inc.', 345.60, 'Industrials', -1.10, -0.32),
  
  -- ETFs (Great for testing balanced portfolios)
  ('a17', 'SPY', 'SPDR S&P 500 ETF Trust', 545.20, 'ETF', 2.10, 0.39),
  ('a18', 'QQQ', 'Invesco QQQ Trust', 480.15, 'ETF', 3.45, 0.72),
  ('a19', 'VTI', 'Vanguard Total Stock Market ETF', 270.80, 'ETF', 1.05, 0.39),
  
  -- Cryptocurrency (Tests large numbers and 24/7 markets if you add that logic later)
  ('a20', 'BTC-USD', 'Bitcoin', 64500.00, 'Cryptocurrency', 1200.00, 1.90),
  ('a21', 'ETH-USD', 'Ethereum', 3450.00, 'Cryptocurrency', -50.00, -1.43);

-- Users table for admin and almoxarife roles
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mocha_user_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  name TEXT,
  role TEXT NOT NULL, -- 'admin' or 'almoxarife'
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Collaborators/Employees table
CREATE TABLE collaborators (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  cpf TEXT NOT NULL UNIQUE,
  company TEXT NOT NULL, -- 'Transareia' or 'Mecbrun'
  function TEXT NOT NULL,
  sector TEXT,
  registration TEXT,
  admission_date DATE,
  phone TEXT,
  email TEXT,
  shirt_size TEXT,
  pants_size TEXT,
  shoe_size TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- EPIs inventory table
CREATE TABLE epis (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  ca_number TEXT,
  expiration_date DATE,
  quantity INTEGER NOT NULL DEFAULT 0,
  category TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Deliveries table
CREATE TABLE deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  collaborator_id INTEGER NOT NULL,
  delivery_date DATETIME NOT NULL,
  signature_type TEXT NOT NULL, -- 'local' or 'remote'
  signature_status TEXT NOT NULL, -- 'signed', 'pending', 'expired'
  signature_data TEXT, -- base64 signature or link
  signature_link TEXT,
  link_expiration DATETIME,
  pdf_url TEXT,
  hash TEXT,
  created_by INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Delivery items table
CREATE TABLE delivery_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  delivery_id INTEGER NOT NULL,
  epi_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_collaborators_cpf ON collaborators(cpf);
CREATE INDEX idx_collaborators_company ON collaborators(company);
CREATE INDEX idx_deliveries_collaborator ON deliveries(collaborator_id);
CREATE INDEX idx_deliveries_status ON deliveries(signature_status);
CREATE INDEX idx_delivery_items_delivery ON delivery_items(delivery_id);
CREATE INDEX idx_delivery_items_epi ON delivery_items(epi_id);

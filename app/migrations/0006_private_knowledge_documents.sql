CREATE TABLE IF NOT EXISTS private_knowledge_documents (
  document_key TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT 'admin',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO private_knowledge_documents(document_key, title, body)
VALUES ('architecture-stack-reference', 'Architecture Knowledge Base — Stack & Systems Reference', '')
ON CONFLICT (document_key) DO NOTHING;

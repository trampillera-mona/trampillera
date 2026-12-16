CREATE TABLE IF NOT EXISTS platform_locales (
  code VARCHAR(16) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  native_name VARCHAR(80) NOT NULL,
  direction VARCHAR(3) NOT NULL DEFAULT 'ltr' CHECK (direction IN ('ltr','rtl')),
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 100,
  translation_status VARCHAR(24) NOT NULL DEFAULT 'IN_PROGRESS'
    CHECK (translation_status IN ('NOT_TRANSLATED','IN_PROGRESS','REVIEW_REQUIRED','PUBLISHED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS platform_locales_single_default
  ON platform_locales (is_default) WHERE is_default = TRUE;

INSERT INTO platform_locales(code,name,native_name,direction,enabled,is_default,sort_order,translation_status) VALUES
('en','English','English','ltr',TRUE,TRUE,1,'PUBLISHED'),
('ms','Malay','Bahasa Melayu','ltr',TRUE,FALSE,2,'IN_PROGRESS'),
('zh-CN','Chinese (Simplified)','简体中文','ltr',TRUE,FALSE,3,'IN_PROGRESS'),
('ta','Tamil','தமிழ்','ltr',TRUE,FALSE,4,'IN_PROGRESS'),
('id','Indonesian','Bahasa Indonesia','ltr',TRUE,FALSE,5,'IN_PROGRESS'),
('ja','Japanese','日本語','ltr',TRUE,FALSE,6,'IN_PROGRESS'),
('ko','Korean','한국어','ltr',TRUE,FALSE,7,'IN_PROGRESS'),
('ar','Arabic','العربية','rtl',TRUE,FALSE,8,'IN_PROGRESS'),
('de','German','Deutsch','ltr',TRUE,FALSE,9,'IN_PROGRESS'),
('fr','French','Français','ltr',TRUE,FALSE,10,'IN_PROGRESS'),
('nl','Dutch','Nederlands','ltr',TRUE,FALSE,11,'IN_PROGRESS'),
('ru','Russian','Русский','ltr',TRUE,FALSE,12,'IN_PROGRESS')
ON CONFLICT (code) DO UPDATE SET
  name=EXCLUDED.name,native_name=EXCLUDED.native_name,direction=EXCLUDED.direction,
  sort_order=EXCLUDED.sort_order,updated_at=NOW();

CREATE TABLE IF NOT EXISTS platform_translations (
  app_key VARCHAR(80) NOT NULL,
  locale_code VARCHAR(16) NOT NULL REFERENCES platform_locales(code) ON UPDATE CASCADE ON DELETE RESTRICT,
  translation_key VARCHAR(180) NOT NULL,
  translation_value TEXT NOT NULL,
  translation_status VARCHAR(24) NOT NULL DEFAULT 'DRAFT'
    CHECK (translation_status IN ('DRAFT','MACHINE_TRANSLATED','HUMAN_REVIEWED','PUBLISHED')),
  updated_by VARCHAR(120) NOT NULL DEFAULT 'admin',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (app_key,locale_code,translation_key),
  CHECK (length(trim(translation_value)) > 0)
);
CREATE INDEX IF NOT EXISTS platform_translations_locale_status
  ON platform_translations(locale_code,translation_status,app_key);

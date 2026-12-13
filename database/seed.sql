-- Seed: only facts with a verified source, plus PM assumptions marked G.

INSERT INTO source (id, name, url, access_method, terms_note, checked_at) VALUES
 ('pm-input',        'AI PM input (hypothetical company)', NULL, 'manual', 'User assumption (G)', '2026-12-13'),
 ('gh-api',          'GitHub REST API', 'https://api.github.com', 'api', 'gh CLI token; core 5000/h, search 30/min', '2026-12-13'),
 ('gh-codex',        'openai/codex repository', 'https://github.com/openai/codex', 'api', 'Public issues/releases', '2026-12-13'),
 ('gh-claude-code',  'anthropics/claude-code repository', 'https://github.com/anthropics/claude-code', 'api', 'Public issues/releases', '2026-12-13'),
 ('sec-edgar',       'SEC EDGAR', 'https://www.sec.gov', 'download', 'Fair Access: declared UA, max 5 req/s (self-imposed)', '2026-12-13'),
 ('anthropic-ipo',   'Anthropic IPO closing announcement', 'https://www.anthropic.com/news/ipo-close', 'manual', NULL, '2026-12-13'),
 ('anthropic-s1a',   'Anthropic PBC S-1/A', 'https://www.sec.gov/Archives/edgar/data/2130357/000162828026068676/anthropicpbc-sx1ax1.htm', 'download', NULL, '2026-12-13'),
 ('anthropic-424b4', 'Anthropic PBC final prospectus (424B4)', 'https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm', 'download', 'Filed 2026-11-19; figures identical to S-1/A 2026-11-02/10/17', '2026-12-13'),
 ('openai-astra-doc','GPT-6.3 Astra (ChatGPT Learn)', 'https://learn.chatgpt.com/docs/whats-new/gpt-63-astra', 'manual', NULL, '2026-12-13');

INSERT INTO entity (id, kind, name, is_ours, meta_json) VALUES
 ('co:strata',    'company', 'STRATA Intelligence', 1,
  '{"evidence_class":"G","founded":2024,"hq":"Seoul, South Korea","stage":"Series A","industry":"Enterprise AI Productivity & Decision Intelligence","target_markets":["Korea","Japan","Southeast Asia"],"target_company_size":"100-3,000 employees","business_model":"B2B SaaS","decision_makers":["CEO","CTO","CFO","AI PM"],"capabilities":{"Enterprise AI Chatbot":"Operational","Internal Document Search":"Operational","Document Summarization":"Operational","GPT and Claude Integration":"Operational","User Access Management":"Basic","Business Data Analytics":"Early Stage","Workflow Automation":"Limited","AI Model Evaluation":"Not Available","Internal AI Application Marketplace":"Not Available","Cross-Department AI Application Reuse":"Not Available","AI ROI Analytics":"Not Available","Enterprise AI Agent Management":"Not Available"}}'),
 ('co:openai',    'company', 'OpenAI', 0, '{"listing":"private"}'),
 ('co:anthropic', 'company', 'Anthropic', 0, '{"listing":"public","exchange":"Nasdaq","ticker":"ANT","listed_on":"2026-11-19","sec_cik":"2130357"}'),
 ('co:microsoft', 'company', 'Microsoft', 0, '{"listing":"public"}'),
 ('co:alphabet',  'company', 'Alphabet', 0, '{"listing":"public"}'),
 ('co:meta',      'company', 'Meta', 0, '{"listing":"public"}'),
 ('pr:codex',       'product', 'OpenAI Codex', 0, NULL),
 ('pr:claude-code', 'product', 'Claude Code', 0, NULL),
 ('md:gpt-6.3-astra', 'model', 'GPT-6.3 Astra', 0, '{"model_id":"gpt-6.3-astra","released":"2026-12-11"}');

INSERT INTO relation (from_id, to_id, type, context, source_id) VALUES
 ('pr:codex',         'co:openai',          'developed_by', '', 'gh-codex'),
 ('pr:claude-code',   'co:anthropic',       'developed_by', '', 'gh-claude-code'),
 ('md:gpt-6.3-astra', 'co:openai',          'developed_by', '', 'openai-astra-doc'),
 ('pr:codex',         'md:gpt-6.3-astra',   'powered_by',   'available model', 'openai-astra-doc');

-- Our company profile: every value is a user assumption (G), editable in Company Profile.
INSERT INTO record (entity_id, category, source_id, period, original_value, normalized_value, unit, currency, evidence_class, layer, methodology) VALUES
 ('co:strata','profile.employees',            'pm-input','as-of 2026-12-13','45',            45,          'people', NULL,  'G','assumption','PM input'),
 ('co:strata','profile.arr',                  'pm-input','as-of 2026-12-13','KRW 1.8B',      1800000000,  'KRW',    'KRW', 'G','assumption','PM input'),
 ('co:strata','profile.total_funding',        'pm-input','as-of 2026-12-13','KRW 8B',        8000000000,  'KRW',    'KRW', 'G','assumption','PM input'),
 ('co:strata','profile.cash_balance',         'pm-input','as-of 2026-12-13','KRW 4.5B',      4500000000,  'KRW',    'KRW', 'G','assumption','PM input'),
 ('co:strata','profile.monthly_net_burn',     'pm-input','as-of 2026-12-13','KRW 250M',      250000000,   'KRW/month','KRW','G','assumption','PM input'),
 ('co:strata','profile.runway_months',        'pm-input','as-of 2026-12-13','18 months',     18,          'months', NULL,  'G','assumption','PM input (= cash / burn)'),
 ('co:strata','profile.enterprise_customers', 'pm-input','as-of 2026-12-13','30',            30,          'customers', NULL,'G','assumption','PM input'),
 ('co:strata','investment.budget',            'pm-input','new product',     'KRW 300M',      300000000,   'KRW',    'KRW', 'G','assumption','PM input'),
 ('co:strata','investment.dev_period_months', 'pm-input','new product',     '6 months',      6,           'months', NULL,  'G','assumption','PM input');

INSERT INTO hypothesis (id, title) VALUES
 ('H1','AI 프로그램 중복 개발'),
 ('H2','부서 간 프로그램 공유의 어려움'),
 ('H3','AI 프로그램 품질 검증 부족'),
 ('H4','AI 사용 비용 관리의 어려움'),
 ('H5','데이터 접근 권한 관리'),
 ('H6','프로그램 유지보수 및 인수인계'),
 ('H7','AI 투자 효과 측정의 어려움');

INSERT INTO criterion (id, name, weight) VALUES
 ('pain',      'Customer Pain Severity', 0.25),
 ('market',    'Market Opportunity',     0.20),
 ('gap',       'Competitive Gap',        0.15),
 ('technical', 'Technical Feasibility',  0.15),
 ('financial', 'Financial Feasibility',  0.15),
 ('strategic', 'Strategic Alignment',    0.10);

INSERT INTO opportunity (id, title) VALUES
 ('A','Enterprise AI Coding Workspace'),
 ('B','AI Workflow Automation'),
 ('C','Internal AI Application Marketplace'),
 ('D','AI Model Evaluation Platform'),
 ('E','Enterprise AI Governance Platform');

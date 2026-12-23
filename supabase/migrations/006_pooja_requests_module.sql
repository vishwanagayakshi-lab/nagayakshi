-- ============================================================
-- POOJA REQUESTS MODULE — extends homam_requests (shown as
-- "Pooja Requests" in the admin) with:
--   • request_kind   — 'request' (on a preferred month) or 'interest'
--                      (special/annual event; temple informs when scheduled)
--   • scheduled_date / scheduled_time — the date the temple fixes
--   • archived_at    — hide handled requests without deleting them
--   • a wider status workflow: new → contacted → approved → scheduled →
--     completed, or rejected / cancelled ('converted' kept for old rows)
-- Safe to run more than once.
-- ============================================================

ALTER TABLE homam_requests
  ADD COLUMN IF NOT EXISTS request_kind   TEXT NOT NULL DEFAULT 'request',
  ADD COLUMN IF NOT EXISTS scheduled_date DATE,
  ADD COLUMN IF NOT EXISTS scheduled_time TEXT,
  ADD COLUMN IF NOT EXISTS archived_at    TIMESTAMPTZ;

ALTER TABLE homam_requests DROP CONSTRAINT IF EXISTS homam_requests_request_kind_check;
ALTER TABLE homam_requests
  ADD CONSTRAINT homam_requests_request_kind_check CHECK (request_kind IN ('request', 'interest'));

-- Interest registrations made before this column existed are marked by a suffix.
UPDATE homam_requests SET request_kind = 'interest'
  WHERE request_kind = 'request' AND homam_type LIKE '% — Interest';

ALTER TABLE homam_requests DROP CONSTRAINT IF EXISTS homam_requests_status_check;
ALTER TABLE homam_requests
  ADD CONSTRAINT homam_requests_status_check CHECK (status IN (
    'new', 'contacted', 'approved', 'scheduled', 'completed', 'rejected', 'cancelled', 'converted'
  ));

CREATE INDEX IF NOT EXISTS idx_homam_requests_kind      ON homam_requests(request_kind);
CREATE INDEX IF NOT EXISTS idx_homam_requests_scheduled ON homam_requests(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_homam_requests_archived  ON homam_requests(archived_at);
CREATE INDEX IF NOT EXISTS idx_homam_requests_created   ON homam_requests(created_at DESC);

-- Keep updated_at current on every change (set_updated_at() is defined in 001).
DROP TRIGGER IF EXISTS trg_homam_requests_updated_at ON homam_requests;
CREATE TRIGGER trg_homam_requests_updated_at
  BEFORE UPDATE ON homam_requests
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

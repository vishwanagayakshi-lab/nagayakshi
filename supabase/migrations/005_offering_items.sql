-- ============================================================
-- OFFERING ITEMS — itemized cart support for Vazhipadu bookings,
-- where a single payment can cover several named offerings at once.
-- ============================================================

ALTER TABLE offerings ADD COLUMN items JSONB;

COMMENT ON COLUMN offerings.items IS
  'Itemized cart for multi-item bookings (e.g. Vazhipadu): '
  '[{"id": "ny-archana", "name": "Archana", "unit_amount": 10, "qty": 2}], amounts in rupees. '
  'NULL for single-purpose offerings (Utsav poojas, general donations).';

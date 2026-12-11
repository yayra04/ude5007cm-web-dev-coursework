-- Loans now need librarian approval: pending -> active -> returned (or rejected).
ALTER TABLE loans ADD COLUMN status VARCHAR(10) NOT NULL DEFAULT 'active'
    CHECK (status IN ('pending', 'active', 'returned', 'rejected'));
UPDATE loans SET status = 'returned' WHERE returned_at IS NOT NULL;
ALTER TABLE loans ALTER COLUMN status SET DEFAULT 'pending';
ALTER TABLE loans ALTER COLUMN due_date DROP NOT NULL;
-- Migration 004: Raise auto-takedown threshold from 5 to 20
-- 5 was trivially gameable by coordinated brigading. 20 is closer to industry norms.

CREATE OR REPLACE FUNCTION update_recipe_report_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE user_recipes SET report_count = report_count + 1
    WHERE id = NEW.recipe_id;
    UPDATE user_recipes SET status = 'taken_down'
    WHERE id = NEW.recipe_id AND report_count >= 20 AND status = 'published';
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE user_recipes SET report_count = GREATEST(report_count - 1, 0)
    WHERE id = OLD.recipe_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

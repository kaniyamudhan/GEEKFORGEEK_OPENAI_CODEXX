ALTER TABLE projects ADD COLUMN status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active','Archived','Trash','Completed'));
ALTER TABLE projects ADD COLUMN favourite INTEGER NOT NULL DEFAULT 0;
ALTER TABLE projects ADD COLUMN modified TEXT;
UPDATE projects SET modified=(SELECT max(created) FROM revisions WHERE project=projects.id);
CREATE TRIGGER project_touch AFTER UPDATE OF revision,status,name,location,budget,favourite ON projects BEGIN
 UPDATE projects SET modified=CURRENT_TIMESTAMP WHERE id=NEW.id;
END;
PRAGMA user_version=3;

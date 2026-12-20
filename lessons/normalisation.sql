-- SQLite 3. Start in a fresh connection. All tables are temporary.
PRAGMA foreign_keys = ON;
BEGIN;

CREATE TEMP TABLE original (
  student_id INTEGER NOT NULL,
  student_name TEXT NOT NULL,
  course_id TEXT NOT NULL,
  title TEXT NOT NULL,
  dept_id TEXT NOT NULL,
  dept_name TEXT NOT NULL,
  mark INTEGER,
  PRIMARY KEY (student_id, course_id)
);
INSERT INTO original VALUES
  (1,'Mina','DB1','Databases','CS','Computing',82),
  (1,'Mina','NW1','Networks','CS','Computing',74),
  (2,'Leo','DB1','Databases','CS','Computing',68);

-- Simulate a partial correction, then undo only that change.
SAVEPOINT bad_edit;
UPDATE original SET title='Database Systems'
WHERE student_id=1 AND course_id='DB1';

SELECT course_id, COUNT(DISTINCT title) AS titles
FROM original GROUP BY course_id
HAVING COUNT(DISTINCT title)>1;
-- DB1 | 2
ROLLBACK TO bad_edit;
RELEASE bad_edit;

CREATE TEMP TABLE students (
  student_id INTEGER PRIMARY KEY,
  student_name TEXT NOT NULL
);
CREATE TEMP TABLE departments (
  dept_id TEXT PRIMARY KEY NOT NULL,
  dept_name TEXT NOT NULL
);
CREATE TEMP TABLE courses (
  course_id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  dept_id TEXT NOT NULL REFERENCES departments(dept_id)
);
CREATE TEMP TABLE enrolments (
  student_id INTEGER NOT NULL REFERENCES students(student_id),
  course_id TEXT NOT NULL REFERENCES courses(course_id),
  mark INTEGER CHECK (mark BETWEEN 0 AND 100),
  PRIMARY KEY (student_id, course_id)
);

INSERT INTO students SELECT DISTINCT student_id, student_name FROM original;
INSERT INTO departments SELECT DISTINCT dept_id, dept_name FROM original;
INSERT INTO courses SELECT DISTINCT course_id, title, dept_id FROM original;
INSERT INTO enrolments SELECT student_id, course_id, mark FROM original;

CREATE TEMP VIEW rebuilt AS
SELECT e.student_id, s.student_name, e.course_id, c.title,
       c.dept_id, d.dept_name, e.mark
FROM enrolments AS e
JOIN students AS s ON s.student_id=e.student_id
JOIN courses AS c ON c.course_id=e.course_id
JOIN departments AS d ON d.dept_id=c.dept_id;

SELECT * FROM rebuilt ORDER BY student_id, course_id;
-- Both tests should report zero. Each input already has a unique pair.
SELECT COUNT(*) AS missing FROM
 (SELECT * FROM original EXCEPT SELECT * FROM rebuilt);
SELECT COUNT(*) AS unexpected FROM
 (SELECT * FROM rebuilt EXCEPT SELECT * FROM original);

UPDATE courses SET title='Database Systems' WHERE course_id='DB1';
SELECT student_name, title, mark FROM rebuilt
WHERE course_id='DB1' ORDER BY student_id;
-- Mina | Database Systems | 82
-- Leo  | Database Systems | 68
COMMIT;

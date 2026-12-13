-- Additive, development-only UniBridge demo data.
-- This file never updates or deletes existing application records.
-- Force a psql error on refusal; \quit may exit successfully on some versions.
\if :{?unibridge_demo_seed}
    \if :unibridge_demo_seed
        \echo 'Development demo-seed opt-in enabled.'
    \else
        \echo 'Refusing to seed: pass -v unibridge_demo_seed=1 to psql.'
        \set ON_ERROR_STOP on
        SELECT 1 / 0;
    \endif
\else
    \echo 'Refusing to seed: pass -v unibridge_demo_seed=1 to psql.'
    \set ON_ERROR_STOP on
    SELECT 1 / 0;
\endif

BEGIN;

SET LOCAL TIME ZONE 'UTC';
SELECT pg_advisory_xact_lock(hashtext('unibridge:development-demo-seed:v1'));

CREATE TEMP TABLE _unibridge_seed_baseline (
    table_name TEXT PRIMARY KEY,
    existing_count BIGINT NOT NULL
) ON COMMIT DROP;

INSERT INTO _unibridge_seed_baseline (table_name, existing_count) VALUES
('users', (SELECT count(*) FROM users)),
('universities', (SELECT count(*) FROM universities)),
('departments', (SELECT count(*) FROM departments)),
('academic_programs', (SELECT count(*) FROM academic_programs)),
('student_profiles', (SELECT count(*) FROM student_profiles)),
('mentor_profiles', (SELECT count(*) FROM mentor_profiles)),
('mentorship_requests', (SELECT count(*) FROM mentorship_requests)),
('mentorship_sessions', (SELECT count(*) FROM mentorship_sessions)),
('events', (SELECT count(*) FROM events)),
('event_registrations', (SELECT count(*) FROM event_registrations)),
('opportunities', (SELECT count(*) FROM opportunities)),
('opportunity_applications', (SELECT count(*) FROM opportunity_applications)),
('forum_categories', (SELECT count(*) FROM forum_categories)),
('forum_posts', (SELECT count(*) FROM forum_posts)),
('forum_comments', (SELECT count(*) FROM forum_comments)),
('post_likes', (SELECT count(*) FROM post_likes)),
('notifications', (SELECT count(*) FROM notifications)),
('refresh_tokens', (SELECT count(*) FROM refresh_tokens)),
('reports', (SELECT count(*) FROM reports)),
('admin_activity_logs', (SELECT count(*) FROM admin_activity_logs));

CREATE TEMP TABLE _unibridge_demo_accounts (
    email TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL,
    department TEXT,
    program TEXT,
    semester INTEGER,
    bio TEXT,
    skills TEXT[],
    interests TEXT[],
    mentor_title TEXT,
    mentor_expertise TEXT[],
    mentor_availability TEXT
) ON COMMIT DROP;

INSERT INTO _unibridge_demo_accounts
    (email, full_name, role, department, program, semester, bio, skills, interests,
     mentor_title, mentor_expertise, mentor_availability)
VALUES
('admin@unibridge.example.com', 'Amina Rahman', 'admin',
 NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
('student1@unibridge.example.com', 'Hassan Malik', 'student',
 'Computer Science', 'BS Computer Science', 5,
 'I enjoy building accessible web tools and collaborating on practical campus projects.',
 ARRAY['JavaScript','Python','UI design'], ARRAY['web development','accessibility','hackathons'],
 NULL, NULL, NULL),
('student2@unibridge.example.com', 'Sara Ahmed', 'student',
 'Software Engineering', 'BS Software Engineering', 7,
 'Interested in reliable software systems, team workflows, and mentoring newer students.',
 ARRAY['Java','Git','testing'], ARRAY['software quality','open source','career growth'],
 NULL, NULL, NULL),
('student3@unibridge.example.com', 'Omar Farooq', 'student',
 'Computer Science', 'BS Computer Science', 3,
 'Exploring algorithms and machine learning while looking for thoughtful project partners.',
 ARRAY['C++','Python','SQL'], ARRAY['algorithms','machine learning','chess'],
 NULL, NULL, NULL),
('student4@unibridge.example.com', 'Maham Iqbal', 'student',
 'Information Technology', 'BS Information Technology', 5,
 'I like solving practical IT problems and learning how teams keep services dependable.',
 ARRAY['Linux','networking','Python'], ARRAY['cloud computing','cybersecurity','volunteering'],
 NULL, NULL, NULL),
('student5@unibridge.example.com', 'Zainab Tariq', 'student',
 'Data Science', 'BS Data Science', 3,
 'Curious about responsible data science and making research results easier to understand.',
 ARRAY['Python','Pandas','statistics'], ARRAY['data visualization','AI ethics','research'],
 NULL, NULL, NULL),
('student6@unibridge.example.com', 'Bilal Hussain', 'student',
 'Business Administration', 'BBA', 5,
 'Working on a student venture and learning how to validate ideas with real customers.',
 ARRAY['market research','Excel','presentations'], ARRAY['entrepreneurship','fintech','leadership'],
 NULL, NULL, NULL),
('student7@unibridge.example.com', 'Noor Siddiqui', 'student',
 'Electrical Engineering', 'BS Electrical Engineering', 7,
 'Interested in embedded systems, energy projects, and interdisciplinary engineering teams.',
 ARRAY['MATLAB','C','circuit design'], ARRAY['renewable energy','robotics','electronics'],
 NULL, NULL, NULL),
('student8@unibridge.example.com', 'Daniyal Khan', 'student',
 'Computer Science', 'BS Computer Science', 6,
 'I build small mobile and backend projects and enjoy sharing what I learn.',
 ARRAY['Kotlin','Node.js','PostgreSQL'], ARRAY['mobile apps','backend systems','football'],
 NULL, NULL, NULL),
('student9@unibridge.example.com', 'Hira Javed', 'student',
 'Software Engineering', 'BS Software Engineering', 4,
 'Focused on product design and frontend engineering, especially useful student tools.',
 ARRAY['HTML','CSS','Figma'], ARRAY['product design','frontend','community building'],
 NULL, NULL, NULL),
('student10@unibridge.example.com', 'Usman Raza', 'student',
 'Data Science', 'BS Data Science', 7,
 'I am exploring applied machine learning and looking for research experience.',
 ARRAY['Python','scikit-learn','SQL'], ARRAY['NLP','research','data engineering'],
 NULL, NULL, NULL),
('student11@unibridge.example.com', 'Areeba Shah', 'student',
 'Business Administration', 'BBA', 3,
 'Interested in marketing strategy, social impact, and helping student organizations grow.',
 ARRAY['copywriting','analytics','Canva'], ARRAY['marketing','social impact','public speaking'],
 NULL, NULL, NULL),
('student12@unibridge.example.com', 'Hamza Yousaf', 'student',
 'Information Technology', 'BS Information Technology', 6,
 'Learning cloud operations and automation through labs and student-led workshops.',
 ARRAY['Linux','Docker','bash'], ARRAY['DevOps','cloud','community workshops'],
 NULL, NULL, NULL),
('student13@unibridge.example.com', 'Mehwish Ali', 'student',
 'Electrical Engineering', 'BS Electrical Engineering', 5,
 'I enjoy collaborative hardware projects and applying engineering to local challenges.',
 ARRAY['Arduino','MATLAB','PCB design'], ARRAY['embedded systems','energy','mentoring'],
 NULL, NULL, NULL),
('student14@unibridge.example.com', 'Talha Qureshi', 'student',
 'Computer Science', 'BS Computer Science', 8,
 'Capstone student interested in secure backend design and helping peers prepare portfolios.',
 ARRAY['C++','PostgreSQL','REST APIs'], ARRAY['backend','security','technical writing'],
 NULL, NULL, NULL),
('student15@unibridge.example.com', 'Laiba Noor', 'student',
 'Software Engineering', 'BS Software Engineering', 5,
 'I enjoy mobile development, peer learning, and organizing welcoming study groups.',
 ARRAY['Flutter','Dart','Git'], ARRAY['mobile development','UX','study groups'],
 NULL, NULL, NULL),
('mentor1@unibridge.example.com', 'Dr. Farah Siddiqui', 'mentor',
 'Computer Science', NULL, NULL, NULL, NULL, NULL,
 'Associate Professor, Computer Science',
 ARRAY['machine learning','research methods','Python'],
 'Tuesdays and Thursdays, 14:00-16:00'),
('mentor2@unibridge.example.com', 'Kamran Bashir', 'mentor',
 'Software Engineering', NULL, NULL, NULL, NULL, NULL,
 'Senior Software Engineer and Alumni Mentor',
 ARRAY['system design','Java','career planning'],
 'Wednesdays, 17:00-19:00'),
('mentor3@unibridge.example.com', 'Nadia Karim', 'mentor',
 'Business Administration', NULL, NULL, NULL, NULL, NULL,
 'Startup Advisor and Entrepreneurship Lecturer',
 ARRAY['business models','market research','pitching'],
 'Mondays, 13:00-15:00'),
('mentor4@unibridge.example.com', 'Imran Shah', 'mentor',
 'Electrical Engineering', NULL, NULL, NULL, NULL, NULL,
 'Embedded Systems Engineer and Visiting Mentor',
 ARRAY['embedded systems','robotics','electronics'],
 'Fridays, 10:00-12:00'),
('mentor5@unibridge.example.com', 'Sana Khalid', 'mentor',
 'Data Science', NULL, NULL, NULL, NULL, NULL,
 'Data Scientist and Research Collaborator',
 ARRAY['data engineering','statistics','responsible AI'],
 'Tuesdays, 16:00-18:00');

INSERT INTO universities (name, slug, location, website, description)
VALUES (
    'UniBridge University',
    'unibridge-university',
    'Lahore, Pakistan',
    'https://unibridge.example.com',
    'A fictional university community used for local UniBridge development and demonstrations.'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO departments (university_id, name, code, description)
SELECT u.id, d.name, d.code, d.description
FROM universities AS u
CROSS JOIN (VALUES
    ('Computer Science', 'CS', 'Computing, algorithms, and intelligent systems.'),
    ('Software Engineering', 'SE', 'Software design, quality, and delivery practices.'),
    ('Electrical Engineering', 'EE', 'Electrical, electronics, and embedded engineering.'),
    ('Business Administration', 'BA', 'Business, management, and entrepreneurship.'),
    ('Information Technology', 'IT', 'Infrastructure, networks, and applied technology.'),
    ('Data Science', 'DS', 'Statistics, data engineering, and responsible analytics.')
) AS d(name, code, description)
WHERE u.slug = 'unibridge-university'
ON CONFLICT (university_id, name) DO NOTHING;

INSERT INTO academic_programs (department_id, name, degree_level, duration_years)
SELECT d.id, p.name, 'Bachelor''s', 4
FROM (VALUES
    ('Computer Science', 'BS Computer Science'),
    ('Software Engineering', 'BS Software Engineering'),
    ('Electrical Engineering', 'BS Electrical Engineering'),
    ('Business Administration', 'BBA'),
    ('Information Technology', 'BS Information Technology'),
    ('Data Science', 'BS Data Science')
) AS p(department_name, name)
JOIN departments AS d ON d.name = p.department_name
JOIN universities AS u ON u.id = d.university_id
WHERE u.slug = 'unibridge-university'
  AND NOT EXISTS (
      SELECT 1
      FROM academic_programs AS existing
      WHERE existing.department_id = d.id AND existing.name = p.name
  );

INSERT INTO users (full_name, email, password_hash, role, status)
SELECT a.full_name, a.email,
       '$2b$12$0I8tAa1hy/Ri6N1CGd6.Ru8wr19TpSvJJ.Pu7f4XusIp2eMejTzma',
       a.role, 'active'
FROM _unibridge_demo_accounts AS a
WHERE NOT EXISTS (
    SELECT 1 FROM users AS existing WHERE lower(existing.email) = lower(a.email)
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO student_profiles
    (user_id, department, semester, program_id, bio, skills, interests, visibility)
SELECT u.id, a.department, a.semester, p.id, a.bio, a.skills, a.interests, 'public'
FROM _unibridge_demo_accounts AS a
JOIN users AS u ON lower(u.email) = lower(a.email)
JOIN departments AS d ON d.name = a.department
JOIN universities AS uni ON uni.id = d.university_id
JOIN academic_programs AS p ON p.department_id = d.id AND p.name = a.program
WHERE a.role = 'student'
  AND u.role = 'student'
  AND uni.slug = 'unibridge-university'
  AND NOT EXISTS (
      SELECT 1 FROM student_profiles AS existing WHERE existing.user_id = u.id
  );

INSERT INTO mentor_profiles (user_id, title, expertise, availability, bio)
SELECT u.id, a.mentor_title, a.mentor_expertise, a.mentor_availability,
       CASE a.email
           WHEN 'mentor1@unibridge.example.com' THEN
               'Supports students with research questions, practical machine learning, and building a thoughtful technical portfolio.'
           WHEN 'mentor2@unibridge.example.com' THEN
               'Helps students turn software engineering fundamentals into reliable team projects and early-career plans.'
           WHEN 'mentor3@unibridge.example.com' THEN
               'Guides student founders through customer discovery, business models, and clear presentations.'
           WHEN 'mentor4@unibridge.example.com' THEN
               'Shares hands-on guidance on embedded projects, robotics prototypes, and engineering career paths.'
           ELSE
               'Advises students on data projects, statistical reasoning, and responsible use of machine learning.'
       END
FROM _unibridge_demo_accounts AS a
JOIN users AS u ON lower(u.email) = lower(a.email)
WHERE a.role = 'mentor'
  AND u.role = 'mentor'
  AND NOT EXISTS (
      SELECT 1 FROM mentor_profiles AS existing WHERE existing.user_id = u.id
  );

CREATE TEMP TABLE _unibridge_demo_requests (
    student_email TEXT NOT NULL,
    mentor_email TEXT NOT NULL,
    status TEXT NOT NULL,
    message TEXT NOT NULL,
    topic TEXT NOT NULL,
    age_days INTEGER NOT NULL
) ON COMMIT DROP;

INSERT INTO _unibridge_demo_requests
    (student_email, mentor_email, status, message, topic, age_days)
VALUES
('student1@unibridge.example.com','mentor1@unibridge.example.com','accepted',
 'I am exploring a small machine-learning project and would value advice on choosing a useful evaluation baseline.',
 'Choosing evaluation baselines for a student ML project', 18),
('student2@unibridge.example.com','mentor2@unibridge.example.com','pending',
 'Could we discuss how to structure a first team software project and keep code reviews constructive?',
 'Team workflows and code reviews', 5),
('student3@unibridge.example.com','mentor1@unibridge.example.com','completed',
 'I would appreciate feedback on my plan for preparing a research poster about interpretable models.',
 'Preparing an interpretable ML research poster', 42),
('student4@unibridge.example.com','mentor4@unibridge.example.com','rejected',
 'I am interested in embedded systems and would like guidance on getting started with a safe prototype.',
 'Getting started with embedded prototypes', 35),
('student5@unibridge.example.com','mentor5@unibridge.example.com','accepted',
 'I am building a public dataset project and need advice on validation and responsible documentation.',
 'Dataset validation and responsible documentation', 12),
('student6@unibridge.example.com','mentor3@unibridge.example.com','pending',
 'Our student team has an early campus-service idea and would like feedback on customer interviews.',
 'Customer discovery for a campus-service idea', 3),
('student7@unibridge.example.com','mentor4@unibridge.example.com','completed',
 'I would like to review my robotics capstone milestones and get suggestions for testing the prototype.',
 'Robotics capstone testing plan', 56),
('student8@unibridge.example.com','mentor2@unibridge.example.com','accepted',
 'Could you review my backend portfolio and recommend a manageable system-design learning path?',
 'Backend portfolio and system design', 9),
('student9@unibridge.example.com','mentor2@unibridge.example.com','pending',
 'I am preparing for a frontend internship and would welcome feedback on my project case studies.',
 'Frontend internship portfolio review', 4),
('student10@unibridge.example.com','mentor5@unibridge.example.com','rejected',
 'I am comparing data-engineering and analytics roles and would like to learn about day-to-day work.',
 'Exploring data career paths', 31),
('student11@unibridge.example.com','mentor3@unibridge.example.com','accepted',
 'I want to understand how student ventures can test a marketing idea without a large budget.',
 'Low-cost marketing experiments', 15),
('student12@unibridge.example.com','mentor2@unibridge.example.com','completed',
 'I would appreciate practical advice on planning a first cloud deployment for our class project.',
 'Planning a first cloud deployment', 63);

INSERT INTO mentorship_requests
    (student_id, mentor_id, message, status, created_at, updated_at)
SELECT student.id, mentor.id, request.message, request.status,
       CURRENT_TIMESTAMP - make_interval(days => request.age_days),
       CURRENT_TIMESTAMP - make_interval(days => GREATEST(request.age_days - 1, 0))
FROM _unibridge_demo_requests AS request
JOIN users AS student
  ON lower(student.email) = lower(request.student_email) AND student.role = 'student'
JOIN users AS mentor
  ON lower(mentor.email) = lower(request.mentor_email) AND mentor.role = 'mentor'
WHERE student.role = 'student'
  AND mentor.role = 'mentor'
  AND NOT EXISTS (
    SELECT 1
    FROM mentorship_requests AS existing
    WHERE existing.student_id = student.id AND existing.mentor_id = mentor.id
)
ON CONFLICT (student_id, mentor_id) DO NOTHING;

INSERT INTO mentorship_sessions
    (request_id, student_id, mentor_id, topic, scheduled_at, status, created_at)
SELECT request_row.id, request_row.student_id, request_row.mentor_id,
       demo_request.topic,
       CASE WHEN demo_request.status = 'completed'
            THEN CURRENT_TIMESTAMP - make_interval(days => demo_request.age_days - 2)
            ELSE CURRENT_TIMESTAMP + make_interval(days => 7 + demo_request.age_days % 14)
       END,
       CASE WHEN demo_request.status = 'completed' THEN 'completed' ELSE 'scheduled' END,
       CURRENT_TIMESTAMP - make_interval(days => GREATEST(demo_request.age_days - 1, 0))
FROM _unibridge_demo_requests AS demo_request
JOIN users AS student ON lower(student.email) = lower(demo_request.student_email)
JOIN users AS mentor ON lower(mentor.email) = lower(demo_request.mentor_email)
JOIN mentorship_requests AS request_row
  ON request_row.student_id = student.id AND request_row.mentor_id = mentor.id
WHERE student.role = 'student'
  AND mentor.role = 'mentor'
  AND request_row.status IN ('accepted', 'completed')
  AND NOT EXISTS (
      SELECT 1 FROM mentorship_sessions AS existing
      WHERE existing.request_id = request_row.id AND existing.topic = demo_request.topic
  );

CREATE TEMP TABLE _unibridge_demo_events (
    title TEXT PRIMARY KEY,
    description TEXT NOT NULL,
    location TEXT NOT NULL,
    days_after INTEGER NOT NULL,
    starts_at TIME NOT NULL,
    duration_minutes INTEGER NOT NULL,
    capacity INTEGER NOT NULL
) ON COMMIT DROP;

INSERT INTO _unibridge_demo_events
    (title, description, location, days_after, starts_at, duration_minutes, capacity)
VALUES
('Annual Technology Conference 2027',
 'A student-focused day of talks on software, data, responsible AI, and the technology careers shaping the region.',
 'Main Auditorium', 24, '09:00', 420, 160),
('AI and Machine Learning Workshop',
 'A guided workshop on building a reproducible baseline, evaluating model quality, and discussing limitations.',
 'Computing Lab 2', 31, '10:00', 180, 48),
('Career Development Seminar',
 'Alumni and faculty share practical advice on CVs, interviews, internships, and early-career decisions.',
 'Business School Hall', 39, '13:00', 150, 100),
('Startup and Entrepreneurship Summit',
 'Student founders and local advisors discuss customer discovery, prototyping, and responsible venture growth.',
 'Innovation Hub', 47, '09:30', 360, 120),
('UniBridge Interdepartmental Hackathon',
 'A collaborative weekend challenge where mixed-discipline teams prototype a useful campus-community solution.',
 'Engineering Complex', 55, '09:00', 720, 100),
('Modern Web Development Bootcamp',
 'A hands-on introduction to accessible interfaces, browser APIs, and reliable frontend project structure.',
 'Computing Lab 1', 63, '10:00', 240, 40),
('Alumni Networking Session',
 'An informal networking session with alumni working in engineering, business, research, and public service.',
 'Student Centre', 71, '16:00', 120, 90),
('Undergraduate Research Symposium',
 'Students present research posters and receive constructive feedback from faculty and peers.',
 'Library Conference Room', 79, '11:00', 240, 80),
('Software Engineering Practices Workshop',
 'Practice planning, code review, testing, and release notes using a small collaborative software exercise.',
 'Computing Lab 3', 87, '14:00', 180, 45),
('Spring University Orientation',
 'A welcoming orientation introducing campus services, student organizations, peer support, and study resources.',
 'Central Courtyard', 95, '09:30', 210, 180);

INSERT INTO events
    (title, description, location, start_at, end_at, capacity, organizer_id, status, created_at)
SELECT e.title, e.description, e.location,
       CURRENT_DATE + e.days_after + e.starts_at,
       CURRENT_DATE + e.days_after + e.starts_at + make_interval(mins => e.duration_minutes),
       e.capacity, admin.id, 'published',
       CURRENT_TIMESTAMP - make_interval(days => e.days_after + 6)
FROM _unibridge_demo_events AS e
JOIN users AS admin ON lower(admin.email) = 'admin@unibridge.example.com'
  AND admin.role = 'admin'
WHERE NOT EXISTS (
    SELECT 1
    FROM events AS existing
    WHERE existing.title = e.title
      AND existing.location = e.location
      AND existing.start_at = CURRENT_DATE + e.days_after + e.starts_at
)
ON CONFLICT DO NOTHING;

INSERT INTO event_registrations (event_id, user_id, status, created_at)
SELECT event_row.id, student.id,
       CASE WHEN attendee.student_number = 5 THEN 'waitlisted' ELSE 'registered' END,
       CURRENT_TIMESTAMP - make_interval(days =>
           (((event_row.event_number + attendee.student_number) % 8) + 1)::integer)
FROM (
    SELECT e.id, e.title, row_number() OVER (ORDER BY e.start_at, e.title) AS event_number
    FROM _unibridge_demo_events AS demo_event
    JOIN events AS e
      ON e.title = demo_event.title
     AND e.location = demo_event.location
     AND e.start_at = CURRENT_DATE + demo_event.days_after + demo_event.starts_at
     AND e.capacity >= 5
     AND e.capacity >= (
         SELECT count(*)
         FROM event_registrations AS registered
         WHERE registered.event_id = e.id AND registered.status = 'registered'
     ) + (
         SELECT count(*)
         FROM generate_series(1, 4) AS demo_student_number(student_number)
         JOIN users AS demo_student
           ON lower(demo_student.email) =
              'student' || demo_student_number.student_number || '@unibridge.example.com'
          AND demo_student.role = 'student'
         WHERE NOT EXISTS (
             SELECT 1
             FROM event_registrations AS existing_registration
             WHERE existing_registration.event_id = e.id
               AND existing_registration.user_id = demo_student.id
         )
     )
    JOIN users AS admin ON admin.id = e.organizer_id
    WHERE lower(admin.email) = 'admin@unibridge.example.com'
      AND admin.role = 'admin'
) AS event_row
CROSS JOIN LATERAL generate_series(1, 5) AS attendee(student_number)
JOIN users AS student
  ON lower(student.email) = 'student' || attendee.student_number || '@unibridge.example.com'
  AND student.role = 'student'
WHERE NOT EXISTS (
    SELECT 1 FROM event_registrations AS existing
    WHERE existing.event_id = event_row.id AND existing.user_id = student.id
)
ON CONFLICT (event_id, user_id) DO NOTHING;

CREATE TEMP TABLE _unibridge_demo_opportunities (
    sequence_number INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    opportunity_type TEXT NOT NULL,
    organization TEXT NOT NULL,
    description TEXT NOT NULL,
    location TEXT NOT NULL,
    deadline_days INTEGER NOT NULL,
    UNIQUE (title, organization)
) ON COMMIT DROP;

INSERT INTO _unibridge_demo_opportunities
    (sequence_number, title, opportunity_type, organization, description, location, deadline_days)
VALUES
(1, 'Software Engineering Intern - Summer 2027', 'internship', 'Northstar Software Lab',
 'Join a supervised product team, contribute tested features, and present a short end-of-term project review.',
 'Lahore, Pakistan', 75),
(2, 'Women in Computing Scholarship 2027', 'scholarship', 'Open Horizons Foundation',
 'A merit and need-aware scholarship supporting undergraduate women pursuing computing degrees.',
 'Pakistan', 90),
(3, 'Data Science Research Assistant', 'research', 'UniBridge Research Office',
 'Assist a faculty group with data cleaning, reproducible notebooks, and a literature review on public datasets.',
 'Lahore, Pakistan', 55),
(4, 'Junior Cloud Operations Internship', 'internship', 'Cedar Cloud Services',
 'Work with a mentor on monitoring, deployment documentation, and a small cloud automation project.',
 'Hybrid - Lahore', 68),
(5, 'Future Founders Student Challenge', 'competition', 'Campus Innovation Hub',
 'Interdisciplinary teams submit a validated campus or community problem and a small prototype plan.',
 'UniBridge University', 48),
(6, 'Graduate Fellowship in Responsible AI', 'graduate_program', 'Responsible Systems Institute',
 'A development fellowship for final-year students interested in evaluation, transparency, and accountable AI.',
 'Remote / Pakistan', 125),
(7, 'Electrical Design Intern', 'internship', 'Bright Circuit Engineering',
 'Support the engineering team with schematic reviews, component research, and documented bench testing.',
 'Lahore, Pakistan', 82),
(8, 'Community Technology Microgrant', 'grant', 'Digital Neighbourhood Trust',
 'Small project grants for student teams building accessible digital tools for local non-profit organizations.',
 'Pakistan', 60),
(9, 'Product Analytics Internship', 'internship', 'Fieldnote Digital',
 'Help a product team define useful metrics, review user feedback, and communicate findings responsibly.',
 'Hybrid - Lahore', 72),
(10, 'Undergraduate Research Poster Award', 'research', 'UniBridge Research Office',
 'Present completed or in-progress research at the spring symposium with a clear methods and limitations section.',
 'UniBridge University', 102),
(11, 'Business Case Competition 2027', 'competition', 'Student Enterprise Network',
 'Teams analyze a fictional business case and propose a practical, evidence-based growth strategy.',
 'Lahore, Pakistan', 42),
(12, 'Open Source Maintainer Internship', 'internship', 'Civic Code Collective',
 'Contribute to an open-source civic technology project with code review, documentation, and accessibility support.',
 'Remote', 88),
(13, 'Emerging Data Engineer Program', 'technology_program', 'Riverbend Analytics',
 'A short learning program covering data pipelines, testing, privacy-aware data handling, and team collaboration.',
 'Remote / Pakistan', 105),
(14, 'Student Sustainability Project Award', 'grant', 'Green Campus Partnership',
 'Recognition and project funding for student proposals that improve campus resource use or environmental learning.',
 'UniBridge University', 64),
(15, 'Graduate Trainee - Software Quality', 'graduate_program', 'Meridian Systems',
 'A structured early-career program in software testing, automation, release readiness, and engineering communication.',
 'Lahore, Pakistan', 140);

INSERT INTO opportunities
    (title, type, organization, description, location, deadline, status, creator_id, created_at)
SELECT o.title, o.opportunity_type, o.organization, o.description, o.location,
       CURRENT_DATE + o.deadline_days, 'open', admin.id,
       CURRENT_TIMESTAMP - make_interval(days => 2 + o.sequence_number)
FROM _unibridge_demo_opportunities AS o
JOIN users AS admin ON lower(admin.email) = 'admin@unibridge.example.com'
  AND admin.role = 'admin'
WHERE NOT EXISTS (
    SELECT 1 FROM opportunities AS existing
    WHERE existing.title = o.title AND existing.organization = o.organization
)
ON CONFLICT DO NOTHING;

INSERT INTO opportunity_applications
    (opportunity_id, user_id, cover_letter, status, created_at)
SELECT opportunity.id, student.id,
       CASE student_data.student_number
           WHEN 1 THEN 'I am interested in this opportunity because it aligns with my current studies and the projects I have completed with my student team.'
           WHEN 2 THEN 'I would value the chance to learn from the team and contribute my academic experience, curiosity, and willingness to take feedback.'
           WHEN 3 THEN 'My coursework and recent project work have prepared me to contribute carefully while continuing to develop practical skills.'
           WHEN 4 THEN 'I am applying to gain experience in this area and can share relevant coursework, project notes, and references during the selection process.'
           ELSE 'This opportunity fits my academic interests. I would be glad to discuss how my experience and learning goals could contribute to the program.'
       END,
       CASE ((opportunity_data.sequence_number + student_data.student_number) % 5)
           WHEN 0 THEN 'submitted'
           WHEN 1 THEN 'under_review'
           WHEN 2 THEN 'shortlisted'
           WHEN 3 THEN 'accepted'
           ELSE 'rejected'
       END,
       CURRENT_TIMESTAMP - make_interval(days =>
           ((opportunity_data.sequence_number + student_data.student_number) % 21) + 1)
FROM _unibridge_demo_opportunities AS opportunity_data
JOIN opportunities AS opportunity
  ON opportunity.title = opportunity_data.title
 AND opportunity.organization = opportunity_data.organization
CROSS JOIN LATERAL generate_series(1, 5) AS student_data(student_number)
JOIN users AS student
  ON lower(student.email) = 'student' || student_data.student_number || '@unibridge.example.com'
  AND student.role = 'student'
WHERE NOT EXISTS (
    SELECT 1 FROM opportunity_applications AS existing
    WHERE existing.opportunity_id = opportunity.id AND existing.user_id = student.id
)
ON CONFLICT (opportunity_id, user_id) DO NOTHING;

INSERT INTO forum_categories (name, description)
VALUES
('General Discussion', 'Campus conversations, introductions, and questions for the wider student community.'),
('Programming', 'Programming questions, project feedback, and practical software development discussions.'),
('Career Advice', 'CVs, interviews, early-career decisions, and professional development.'),
('Scholarships', 'Scholarship opportunities, application advice, and funding questions.'),
('Internships', 'Internship experiences, applications, and workplace learning.'),
('Academic Help', 'Study groups, course questions, and peer-to-peer academic support.'),
('Technology', 'Technology news, research, tools, and thoughtful technical discussion.'),
('University Life', 'Societies, campus events, student services, and day-to-day university life.')
ON CONFLICT (name) DO NOTHING;

CREATE TEMP TABLE _unibridge_demo_posts (
    author_email TEXT NOT NULL,
    category_name TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    days_ago INTEGER NOT NULL,
    PRIMARY KEY (author_email, title)
) ON COMMIT DROP;

INSERT INTO _unibridge_demo_posts
    (author_email, category_name, title, content, days_ago)
VALUES
('student1@unibridge.example.com','Programming','How are you testing keyboard access in student projects?',
 $$I have finished the main flow for our department event page, but I want to make sure it works well without a mouse. Which keyboard checks do you include before asking classmates to try a page?$$, 2),
('student2@unibridge.example.com','Career Advice','What made your first code review feel useful?',
 $$For our capstone we are introducing peer review. I am hoping to make comments specific and kind rather than just pointing out style differences. What helped you get better feedback when you were starting out?$$, 3),
('student3@unibridge.example.com','Academic Help','Looking for a small study group for algorithms',
 $$I am revising graph traversal and dynamic programming this month. A weekly session where each person explains one problem would help me keep a steady pace. Reply if you would like to meet in the library study area.$$ , 4),
('student4@unibridge.example.com','Technology','Notes from our campus network monitoring lab',
 $$Our lab exercise showed how much clearer an incident becomes when we record timestamps, expected behavior, and what changed. I would be interested in hearing how others document troubleshooting without collecting unnecessary personal data.$$ , 5),
('student5@unibridge.example.com','Technology','A simple checklist for a reproducible data notebook',
 $$I am preparing a notebook for a class project and wrote down the data source, package versions, cleaning steps, and known limitations. Is there another detail that has saved you time when revisiting an analysis a few weeks later?$$, 6),
('student6@unibridge.example.com','Career Advice','How should a student team validate an early idea?',
 $$Our group has an idea for helping students find peer study sessions. Before we build anything, we want to ask better questions and avoid leading people. What are some respectful ways to learn whether the problem is real?$$, 7),
('student7@unibridge.example.com','Programming','Choosing a microcontroller for a semester prototype',
 $$We are planning a low-cost sensor prototype for a class demonstration. The requirements are modest, but we need good documentation and dependable parts. What trade-offs did you consider for your first embedded project?$$, 8),
('student8@unibridge.example.com','Internships','What do you wish you had included in your internship portfolio?',
 $$I am updating my portfolio with two class projects. I plan to describe the problem, my contribution, and what I learned, but I am unsure how much implementation detail is useful. Alumni advice would be appreciated.$$ , 9),
('student9@unibridge.example.com','Programming','Sharing a small accessible forms pattern',
 $$I made a reusable form example with visible labels, inline error text, and a summary for invalid fields. I would be glad to share it with anyone reviewing their student organization registration pages.$$ , 10),
('student10@unibridge.example.com','Scholarships','How are you organizing scholarship deadlines?',
 $$I am comparing a few scholarships with different document requirements. A spreadsheet helps, but I still forget which references need advance notice. What system works for you without turning applications into a full-time job?$$, 11),
('student11@unibridge.example.com','University Life','Planning a welcoming first meeting for a society',
 $$Our society is preparing an open meeting for students who have never joined before. We want a short activity that makes it easy to talk to someone new without putting people on the spot. What has worked at your club?$$, 12),
('student12@unibridge.example.com','Technology','What should a beginner automate first in a class project?',
 $$I have started writing small scripts for repeated setup tasks, but I do not want to make a project harder to understand. Which simple automation has made the biggest difference for your coursework or group work?$$, 13),
('student13@unibridge.example.com','Academic Help','Finding a partner for an energy-monitoring prototype',
 $$I am exploring a basic energy-monitoring demonstration for our lab course. I would like to compare measurement approaches and plan safe, clearly documented tests. If you have an interest in sensors or data visualization, let us connect.$$ , 14),
('student14@unibridge.example.com','Programming','How do you keep API error messages helpful?',
 $$Our capstone API currently returns a generic error for several invalid requests. I want to give the frontend enough detail to help users while keeping internal implementation information private. How do you draw that line?$$, 15),
('student15@unibridge.example.com','University Life','Would anyone join a weekly peer learning hour?',
 $$A few of us are thinking about a low-pressure weekly session where students can bring a project question, share a useful resource, or just work alongside others. Which day and format would make it easiest to attend?$$, 16),
('mentor1@unibridge.example.com','Academic Help','A reminder about baselines in student research',
 $$When comparing a new model or method, begin with a simple baseline and explain why it is relevant. Clear evaluation and honest limitations often make a project more convincing than a complicated model with unclear evidence.$$ , 17),
('mentor2@unibridge.example.com','Career Advice','A practical way to prepare for a technical interview',
 $$Pick one project you can explain from the user problem to the trade-offs you made. Practice describing what you would improve next, and be comfortable saying when you do not know something yet.$$ , 18),
('mentor3@unibridge.example.com','Career Advice','Customer interviews are for learning, not pitching',
 $$For a student venture, ask people to describe what they do today and where it becomes difficult. Avoid asking whether they like your solution before you understand the problem.$$ , 19),
('mentor4@unibridge.example.com','Programming','Documenting a safe hardware prototype',
 $$A useful prototype note includes its intended use, limits, wiring diagram, test conditions, and what should not be connected. That makes peer review safer and helps the next team continue your work.$$ , 20),
('mentor5@unibridge.example.com','Technology','Keep data provenance close to the analysis',
 $$A notebook is easier to trust when readers can see where the data came from, what was excluded, and what the analysis cannot conclude. Please avoid uploading personal or restricted data to public repositories.$$ , 21),
('student2@unibridge.example.com','Internships','A calm approach to internship applications',
 $$I am trying to tailor a short application note to each role instead of sending the same message everywhere. A clear example of my work and one specific reason for applying feels more genuine. What do recruiters find useful?$$ , 22),
('student5@unibridge.example.com','Technology','Study session: reading a model evaluation report',
 $$Would anyone like to meet this Friday and compare how precision, recall, and class balance affect a small classification example? We can bring our own notes and focus on interpreting results, not just calculating a score.$$ , 23),
('student6@unibridge.example.com','Scholarships','Peer review for a scholarship statement',
 $$I am drafting a statement about a community project and would appreciate feedback on clarity and structure. I am happy to exchange reviews, especially with someone applying for a different program.$$ , 24),
('student8@unibridge.example.com','Programming','When should a student project add a database index?',
 $$We have a small search page and are learning about indexes in class. I understand the basic speed trade-off, but I would like an example of how to reason from a query pattern rather than adding indexes everywhere.$$ , 25),
('student10@unibridge.example.com','University Life','Thanks to everyone who shared research poster tips',
 $$The advice about making the question and method visible from a distance helped our group reorganize a poster draft. We are planning a practice walkthrough before the symposium and would welcome a few volunteers.$$ , 26);

INSERT INTO forum_posts (author_id, category_id, title, content, status, created_at, updated_at)
SELECT author.id, category.id, demo_post.title, demo_post.content, 'published',
       CURRENT_TIMESTAMP - make_interval(days => demo_post.days_ago),
       CURRENT_TIMESTAMP - make_interval(days => demo_post.days_ago)
FROM _unibridge_demo_posts AS demo_post
JOIN _unibridge_demo_accounts AS author_account
  ON lower(author_account.email) = lower(demo_post.author_email)
JOIN users AS author
  ON lower(author.email) = lower(author_account.email)
 AND author.role = author_account.role
JOIN forum_categories AS category ON category.name = demo_post.category_name
WHERE NOT EXISTS (
    SELECT 1 FROM forum_posts AS existing
    WHERE existing.author_id = author.id AND existing.title = demo_post.title
)
ON CONFLICT DO NOTHING;

CREATE TEMP TABLE _unibridge_demo_comments (
    post_title TEXT NOT NULL,
    post_author_email TEXT NOT NULL,
    author_email TEXT NOT NULL,
    content TEXT NOT NULL,
    days_ago INTEGER NOT NULL
) ON COMMIT DROP;

INSERT INTO _unibridge_demo_comments
    (post_title, post_author_email, author_email, content, days_ago)
VALUES
('How are you testing keyboard access in student projects?','student1@unibridge.example.com','student9@unibridge.example.com',
 'I start by tabbing through the page and checking that focus is visible and follows the same order as the content. Testing one real form with a keyboard-only classmate caught issues my automated checks missed.', 2),
('How are you testing keyboard access in student projects?','student1@unibridge.example.com','student1@unibridge.example.com',
 'That is helpful. I will add a keyboard-only pass to our test notes and ask someone unfamiliar with the page to try the registration flow.', 1),
('What made your first code review feel useful?','student2@unibridge.example.com','mentor2@unibridge.example.com',
 'A review felt most useful when the reviewer asked about the intent first, then suggested a small change with an explanation. It kept the conversation about the code rather than the person.', 3),
('What made your first code review feel useful?','student2@unibridge.example.com','student14@unibridge.example.com',
 'We have had good results with a short checklist for correctness, readability, and tests. Optional style suggestions stay separate from required changes.', 2),
('Looking for a small study group for algorithms','student3@unibridge.example.com','student8@unibridge.example.com',
 'I would join. A rotating explainer could help us notice where our reasoning is unclear before we look at the solution.', 4),
('Looking for a small study group for algorithms','student3@unibridge.example.com','student3@unibridge.example.com',
 'Great idea. I can bring a graph problem next week and share the room details once we settle on a time.', 3),
('Notes from our campus network monitoring lab','student4@unibridge.example.com','mentor4@unibridge.example.com',
 'Separating observed symptoms from assumptions is a strong habit. Include only the logs needed for the exercise and redact identifiers before sharing them.', 5),
('Notes from our campus network monitoring lab','student4@unibridge.example.com','student12@unibridge.example.com',
 'We used a small timeline table in our lab report and it made the handoff much clearer. I can share the blank template.', 4),
('A simple checklist for a reproducible data notebook','student5@unibridge.example.com','mentor5@unibridge.example.com',
 'Please also record the dataset version or retrieval date and a short note about missing values. If the source has usage restrictions, capture those too.', 6),
('A simple checklist for a reproducible data notebook','student5@unibridge.example.com','student10@unibridge.example.com',
 'Pinning package versions saved us time. We also added a short README with the command that runs the notebook from a clean environment.', 5),
('How should a student team validate an early idea?','student6@unibridge.example.com','mentor3@unibridge.example.com',
 'Ask about the last time the problem happened and what the person did next. Concrete past behavior is usually more informative than asking whether they would use an idea.', 7),
('How should a student team validate an early idea?','student6@unibridge.example.com','student11@unibridge.example.com',
 'We learned a lot by asking society members to walk us through their current process. We took notes without recording names unless they explicitly agreed.', 6),
('Choosing a microcontroller for a semester prototype','student7@unibridge.example.com','student13@unibridge.example.com',
 'We found that library support and the availability of spare boards mattered more than a small difference in specifications for our course prototype.', 8),
('Choosing a microcontroller for a semester prototype','student7@unibridge.example.com','mentor4@unibridge.example.com',
 'Write down the voltage and current limits before selecting components, and ask your lab supervisor to review the setup before powering it.', 7),
('What do you wish you had included in your internship portfolio?','student8@unibridge.example.com','student2@unibridge.example.com',
 'A short section on what changed after feedback was useful in my interviews. It showed how I work with a team, not only what the final screen looked like.', 9),
('What do you wish you had included in your internship portfolio?','student8@unibridge.example.com','mentor2@unibridge.example.com',
 'Include your own contribution and link to a small, well-documented example. Do not share confidential work from a previous employer or classmate.', 8),
('Sharing a small accessible forms pattern','student9@unibridge.example.com','student1@unibridge.example.com',
 'Could you add an example of how the error summary links back to each field? That would be useful for our event signup form.', 10),
('Sharing a small accessible forms pattern','student9@unibridge.example.com','student9@unibridge.example.com',
 'Yes, I will add anchors and make sure the message is announced when validation fails. I will share the example after our review.', 9),
('How are you organizing scholarship deadlines?','student10@unibridge.example.com','student11@unibridge.example.com',
 'I set a reminder a week before each deadline and ask for references at least two weeks early. A shared checklist also helps me track transcripts and essays separately.', 11),
('How are you organizing scholarship deadlines?','student10@unibridge.example.com','student10@unibridge.example.com',
 'Thanks, the earlier reference reminder is a good addition. I am going to add one column for who I have contacted and when.', 10),
('Planning a welcoming first meeting for a society','student11@unibridge.example.com','student15@unibridge.example.com',
 'A pair activity with a simple prompt worked well for our group. Let people pass if they prefer to listen at first.', 12),
('Planning a welcoming first meeting for a society','student11@unibridge.example.com','student11@unibridge.example.com',
 'I like the opt-in approach. We will also share the agenda in advance so new members know what to expect.', 11),
('What should a beginner automate first in a class project?','student12@unibridge.example.com','student2@unibridge.example.com',
 'A documented setup command and a test command were the first useful automations for our team. They reduced the number of environment-specific instructions.', 13),
('What should a beginner automate first in a class project?','student12@unibridge.example.com','student12@unibridge.example.com',
 'That gives me a manageable starting point. I will document the manual steps before deciding what is worth scripting.', 12),
('Finding a partner for an energy-monitoring prototype','student13@unibridge.example.com','student7@unibridge.example.com',
 'I am interested in comparing the sensor options. Could we first agree on what range and accuracy the demonstration actually needs?', 14),
('Finding a partner for an energy-monitoring prototype','student13@unibridge.example.com','mentor4@unibridge.example.com',
 'Please bring the requirements and proposed wiring to the lab supervisor before testing. I can help review the measurement plan after that.', 13),
('How do you keep API error messages helpful?','student14@unibridge.example.com','student9@unibridge.example.com',
 'We show a clear action the user can take, like checking a field, while logging technical context separately for maintainers.', 15),
('How do you keep API error messages helpful?','student14@unibridge.example.com','student14@unibridge.example.com',
 'That distinction helps. We will avoid returning database details and add a stable error code for support diagnostics.', 14),
('Would anyone join a weekly peer learning hour?','student15@unibridge.example.com','student3@unibridge.example.com',
 'I would try a Thursday afternoon session. A quiet work period followed by optional questions could make it comfortable for different experience levels.', 16),
('Would anyone join a weekly peer learning hour?','student15@unibridge.example.com','student15@unibridge.example.com',
 'Thursday sounds promising. I will make a short poll and keep the first meetup informal.', 15),
('A reminder about baselines in student research','mentor1@unibridge.example.com','student5@unibridge.example.com',
 'Would a simple majority-class baseline be reasonable for our imbalanced dataset, alongside a short explanation of its limitations?', 17),
('A reminder about baselines in student research','mentor1@unibridge.example.com','mentor1@unibridge.example.com',
 'Yes, that can be a useful reference point. Also compare against a baseline that reflects how the result might be used in practice.', 16),
('A practical way to prepare for a technical interview','mentor2@unibridge.example.com','student8@unibridge.example.com',
 'I am going to practice a concise walkthrough of my backend project and include one decision I would revisit with more time.', 18),
('A practical way to prepare for a technical interview','mentor2@unibridge.example.com','mentor2@unibridge.example.com',
 'That is a strong format. A short architecture sketch can help, but make sure it is your own work and does not expose private details.', 17),
('Customer interviews are for learning, not pitching','mentor3@unibridge.example.com','student6@unibridge.example.com',
 'Would you recommend interviewing students who do not already know our team, to avoid hearing only supportive feedback?', 19),
('Customer interviews are for learning, not pitching','mentor3@unibridge.example.com','mentor3@unibridge.example.com',
 'Yes. Include people with different routines and let them describe the problem before introducing your concept.', 18),
('Documenting a safe hardware prototype','mentor4@unibridge.example.com','student7@unibridge.example.com',
 'We are adding a pre-test checklist and supervisor sign-off to our lab notes. Is there a good way to document changes between revisions?', 20),
('Documenting a safe hardware prototype','mentor4@unibridge.example.com','mentor4@unibridge.example.com',
 'Keep a dated revision log with the change, reason, and test result. That is usually enough to make a student prototype easier to review.', 19),
('Keep data provenance close to the analysis','mentor5@unibridge.example.com','student10@unibridge.example.com',
 'We found an open dataset with unclear update frequency. I will capture the retrieval date and link to its license in our project notes.', 21),
('Keep data provenance close to the analysis','mentor5@unibridge.example.com','mentor5@unibridge.example.com',
 'Good plan. If the license or permitted use is unclear, check with the data owner before redistributing any copy.', 20);

INSERT INTO forum_comments (post_id, author_id, content, created_at)
SELECT post.id, author.id, demo_comment.content,
       CURRENT_TIMESTAMP - make_interval(days => demo_comment.days_ago)
FROM _unibridge_demo_comments AS demo_comment
JOIN _unibridge_demo_accounts AS post_author_account
  ON lower(post_author_account.email) = lower(demo_comment.post_author_email)
JOIN users AS post_author
  ON lower(post_author.email) = lower(post_author_account.email)
 AND post_author.role = post_author_account.role
JOIN forum_posts AS post
  ON post.author_id = post_author.id AND post.title = demo_comment.post_title
JOIN _unibridge_demo_accounts AS comment_author_account
  ON lower(comment_author_account.email) = lower(demo_comment.author_email)
JOIN users AS author
  ON lower(author.email) = lower(comment_author_account.email)
 AND author.role = comment_author_account.role
WHERE NOT EXISTS (
    SELECT 1 FROM forum_comments AS existing
    WHERE existing.post_id = post.id
      AND existing.author_id = author.id
      AND existing.content = demo_comment.content
)
ON CONFLICT DO NOTHING;

INSERT INTO post_likes (post_id, user_id)
SELECT post.id, liker.id
FROM (
    SELECT p.id, p.author_id,
           row_number() OVER (ORDER BY p.title, p.id) AS post_number
    FROM _unibridge_demo_posts AS demo_post
    JOIN _unibridge_demo_accounts AS author_account
      ON lower(author_account.email) = lower(demo_post.author_email)
    JOIN users AS author
      ON lower(author.email) = lower(author_account.email)
     AND author.role = author_account.role
    JOIN forum_posts AS p ON p.author_id = author.id AND p.title = demo_post.title
) AS post
CROSS JOIN LATERAL generate_series(1, 3) AS like_slot(slot_number)
JOIN (
    SELECT u.id, row_number() OVER (ORDER BY u.email) AS user_number
    FROM _unibridge_demo_accounts AS a
    JOIN users AS u ON lower(u.email) = lower(a.email)
    WHERE a.role IN ('student', 'mentor')
) AS liker
  ON liker.user_number = ((post.post_number + like_slot.slot_number - 1) % 20) + 1
WHERE liker.id <> post.author_id
ON CONFLICT (post_id, user_id) DO NOTHING;

INSERT INTO notifications (user_id, title, message, type, is_read, created_at)
SELECT recipient.id,
       CASE request.status
           WHEN 'accepted' THEN 'Mentorship request accepted'
           WHEN 'rejected' THEN 'Mentorship request update'
           WHEN 'completed' THEN 'Mentorship session completed'
           ELSE 'New mentorship request'
       END,
       CASE request.status
           WHEN 'accepted' THEN mentor.full_name || ' accepted your mentorship request.'
           WHEN 'rejected' THEN mentor.full_name || ' reviewed your mentorship request.'
           WHEN 'completed' THEN 'Your mentorship conversation with ' || mentor.full_name || ' is marked complete.'
           ELSE student.full_name || ' sent you a mentorship request.'
       END,
       'mentorship',
       request.status IN ('completed', 'rejected'),
       request_row.created_at
FROM _unibridge_demo_requests AS request
JOIN users AS student ON lower(student.email) = lower(request.student_email)
JOIN users AS mentor ON lower(mentor.email) = lower(request.mentor_email)
JOIN mentorship_requests AS request_row
  ON request_row.student_id = student.id AND request_row.mentor_id = mentor.id
JOIN users AS recipient
  ON recipient.id = CASE WHEN request.status = 'pending' THEN mentor.id ELSE student.id END
WHERE NOT EXISTS (
    SELECT 1 FROM notifications AS existing
    WHERE existing.user_id = recipient.id
      AND existing.title = CASE request.status
          WHEN 'accepted' THEN 'Mentorship request accepted'
          WHEN 'rejected' THEN 'Mentorship request update'
          WHEN 'completed' THEN 'Mentorship session completed'
          ELSE 'New mentorship request'
      END
      AND existing.message = CASE request.status
          WHEN 'accepted' THEN mentor.full_name || ' accepted your mentorship request.'
          WHEN 'rejected' THEN mentor.full_name || ' reviewed your mentorship request.'
          WHEN 'completed' THEN 'Your mentorship conversation with ' || mentor.full_name || ' is marked complete.'
          ELSE student.full_name || ' sent you a mentorship request.'
      END
);

INSERT INTO notifications (user_id, title, message, type, is_read, created_at)
SELECT student.id, 'Event registration confirmed',
       'Your place is registered for ' || event.title || '.',
       'event_registration', FALSE, registration.created_at
FROM event_registrations AS registration
JOIN events AS event ON event.id = registration.event_id
JOIN users AS student ON student.id = registration.user_id
JOIN _unibridge_demo_events AS demo_event ON demo_event.title = event.title
JOIN users AS admin ON admin.id = event.organizer_id
WHERE lower(admin.email) = 'admin@unibridge.example.com'
  AND admin.role = 'admin'
  AND lower(student.email) = 'student1@unibridge.example.com'
  AND student.role = 'student'
  AND registration.status = 'registered'
  AND NOT EXISTS (
      SELECT 1 FROM notifications AS existing
      WHERE existing.user_id = student.id
        AND existing.title = 'Event registration confirmed'
        AND existing.message = 'Your place is registered for ' || event.title || '.'
  );

INSERT INTO notifications (user_id, title, message, type, is_read, created_at)
SELECT student.id,
       CASE application.status
           WHEN 'accepted' THEN 'Opportunity application accepted'
           WHEN 'rejected' THEN 'Opportunity application update'
           WHEN 'shortlisted' THEN 'Opportunity application shortlisted'
           WHEN 'under_review' THEN 'Opportunity application under review'
           ELSE 'Opportunity application submitted'
       END,
       'Your application for ' || opportunity.title || ' is ' ||
           replace(application.status, '_', ' ') || '.',
       'opportunity_application',
       application.status IN ('accepted', 'rejected'),
       application.created_at
FROM opportunity_applications AS application
JOIN opportunities AS opportunity ON opportunity.id = application.opportunity_id
JOIN _unibridge_demo_opportunities AS demo_opportunity
  ON demo_opportunity.title = opportunity.title
 AND demo_opportunity.organization = opportunity.organization
JOIN users AS student ON student.id = application.user_id AND student.role = 'student'
WHERE lower(student.email) = 'student2@unibridge.example.com'
  AND NOT EXISTS (
      SELECT 1 FROM notifications AS existing
      WHERE existing.user_id = student.id
        AND existing.title = CASE application.status
            WHEN 'accepted' THEN 'Opportunity application accepted'
            WHEN 'rejected' THEN 'Opportunity application update'
            WHEN 'shortlisted' THEN 'Opportunity application shortlisted'
            WHEN 'under_review' THEN 'Opportunity application under review'
            ELSE 'Opportunity application submitted'
        END
        AND existing.message = 'Your application for ' || opportunity.title || ' is ' ||
            replace(application.status, '_', ' ') || '.'
  );

INSERT INTO reports (reporter_id, target_type, target_id, reason, status, created_at)
SELECT reporter.id, 'forum_post', post.id, report.reason, report.status,
       CURRENT_TIMESTAMP - make_interval(days => report.days_ago)
FROM (VALUES
    ('student3@unibridge.example.com',
     'What do you wish you had included in your internship portfolio?',
     'This development sample report demonstrates a request to review a possible duplicate discussion.',
     'open', 3),
    ('student6@unibridge.example.com',
     'A simple checklist for a reproducible data notebook',
     'This development sample report flags a category that may need moderator review.',
     'in_review', 6),
    ('student11@unibridge.example.com',
     'Sharing a small accessible forms pattern',
     'This development sample report records a resolved formatting concern for moderation workflow testing.',
     'resolved', 9)
) AS report(reporter_email, post_title, reason, status, days_ago)
JOIN users AS reporter ON lower(reporter.email) = lower(report.reporter_email)
  AND reporter.role = 'student'
JOIN users AS post_author
  ON post_author.email = CASE report.post_title
      WHEN 'What do you wish you had included in your internship portfolio?'
          THEN 'student8@unibridge.example.com'
      WHEN 'A simple checklist for a reproducible data notebook'
          THEN 'student5@unibridge.example.com'
      ELSE 'student9@unibridge.example.com'
  END
JOIN forum_posts AS post ON post.author_id = post_author.id AND post.title = report.post_title
WHERE NOT EXISTS (
    SELECT 1 FROM reports AS existing
    WHERE existing.reporter_id = reporter.id
      AND existing.target_type = 'forum_post'
      AND existing.target_id = post.id
      AND existing.reason = report.reason
);

INSERT INTO admin_activity_logs (admin_id, action, details, created_at)
SELECT admin.id, activity.action,
       jsonb_build_object(
           'seed_marker', 'unibridge_demo_v1',
           'environment', 'development',
           'fictional', TRUE,
           'description', activity.description
       ),
       CURRENT_TIMESTAMP - make_interval(days => activity.days_ago)
FROM users AS admin
CROSS JOIN (VALUES
    ('DEMO SEED: university reference data prepared',
     'Fictional development university, departments, and programs were added if missing.', 12),
    ('DEMO SEED: community sample content prepared',
     'Fictional student and mentor discussion examples were added for local UI testing.', 8),
    ('DEMO SEED: opportunities and events prepared',
     'Fictional local opportunities and campus events were added for development demonstrations.', 4)
) AS activity(action, description, days_ago)
WHERE lower(admin.email) = 'admin@unibridge.example.com'
  AND admin.role = 'admin'
  AND NOT EXISTS (
      SELECT 1 FROM admin_activity_logs AS existing
      WHERE existing.admin_id = admin.id
        AND existing.action = activity.action
        AND existing.details->>'seed_marker' = 'unibridge_demo_v1'
  );

-- Authentication refresh tokens are operational state; this seed never inserts
-- or revokes rows in refresh_tokens.
SELECT baseline.table_name,
       baseline.existing_count,
       totals.current_count,
       totals.current_count - baseline.existing_count AS inserted_count
FROM _unibridge_seed_baseline AS baseline
CROSS JOIN LATERAL (
    SELECT CASE baseline.table_name
        WHEN 'users' THEN (SELECT count(*) FROM users)
        WHEN 'universities' THEN (SELECT count(*) FROM universities)
        WHEN 'departments' THEN (SELECT count(*) FROM departments)
        WHEN 'academic_programs' THEN (SELECT count(*) FROM academic_programs)
        WHEN 'student_profiles' THEN (SELECT count(*) FROM student_profiles)
        WHEN 'mentor_profiles' THEN (SELECT count(*) FROM mentor_profiles)
        WHEN 'mentorship_requests' THEN (SELECT count(*) FROM mentorship_requests)
        WHEN 'mentorship_sessions' THEN (SELECT count(*) FROM mentorship_sessions)
        WHEN 'events' THEN (SELECT count(*) FROM events)
        WHEN 'event_registrations' THEN (SELECT count(*) FROM event_registrations)
        WHEN 'opportunities' THEN (SELECT count(*) FROM opportunities)
        WHEN 'opportunity_applications' THEN (SELECT count(*) FROM opportunity_applications)
        WHEN 'forum_categories' THEN (SELECT count(*) FROM forum_categories)
        WHEN 'forum_posts' THEN (SELECT count(*) FROM forum_posts)
        WHEN 'forum_comments' THEN (SELECT count(*) FROM forum_comments)
        WHEN 'post_likes' THEN (SELECT count(*) FROM post_likes)
        WHEN 'notifications' THEN (SELECT count(*) FROM notifications)
        WHEN 'refresh_tokens' THEN (SELECT count(*) FROM refresh_tokens)
        WHEN 'reports' THEN (SELECT count(*) FROM reports)
        WHEN 'admin_activity_logs' THEN (SELECT count(*) FROM admin_activity_logs)
    END AS current_count
) AS totals
ORDER BY baseline.table_name;

COMMIT;

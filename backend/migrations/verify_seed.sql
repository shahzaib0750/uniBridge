-- Read-only verification queries for the UniBridge development demo seed.

SELECT table_name, total_records
FROM (
    SELECT 'users' AS table_name, count(*) AS total_records FROM users
    UNION ALL SELECT 'universities', count(*) FROM universities
    UNION ALL SELECT 'departments', count(*) FROM departments
    UNION ALL SELECT 'academic_programs', count(*) FROM academic_programs
    UNION ALL SELECT 'student_profiles', count(*) FROM student_profiles
    UNION ALL SELECT 'mentor_profiles', count(*) FROM mentor_profiles
    UNION ALL SELECT 'mentorship_requests', count(*) FROM mentorship_requests
    UNION ALL SELECT 'mentorship_sessions', count(*) FROM mentorship_sessions
    UNION ALL SELECT 'events', count(*) FROM events
    UNION ALL SELECT 'event_registrations', count(*) FROM event_registrations
    UNION ALL SELECT 'opportunities', count(*) FROM opportunities
    UNION ALL SELECT 'opportunity_applications', count(*) FROM opportunity_applications
    UNION ALL SELECT 'forum_categories', count(*) FROM forum_categories
    UNION ALL SELECT 'forum_posts', count(*) FROM forum_posts
    UNION ALL SELECT 'forum_comments', count(*) FROM forum_comments
    UNION ALL SELECT 'post_likes', count(*) FROM post_likes
    UNION ALL SELECT 'notifications', count(*) FROM notifications
    UNION ALL SELECT 'refresh_tokens', count(*) FROM refresh_tokens
    UNION ALL SELECT 'reports', count(*) FROM reports
    UNION ALL SELECT 'admin_activity_logs', count(*) FROM admin_activity_logs
) AS totals
ORDER BY table_name;

SELECT role, status, count(*) AS demo_accounts
FROM users
WHERE lower(email) = 'admin@unibridge.example.com'
   OR lower(email) LIKE 'student%@unibridge.example.com'
   OR lower(email) LIKE 'mentor%@unibridge.example.com'
GROUP BY role, status
ORDER BY role, status;

SELECT
    (SELECT count(*) FROM (
        SELECT lower(email)
        FROM users
        WHERE lower(email) = 'admin@unibridge.example.com'
           OR lower(email) LIKE 'student%@unibridge.example.com'
           OR lower(email) LIKE 'mentor%@unibridge.example.com'
        GROUP BY lower(email)
        HAVING count(*) > 1
    ) AS duplicates) AS duplicate_demo_email_groups,
    (SELECT count(*)
     FROM users AS u
     LEFT JOIN student_profiles AS sp ON sp.user_id = u.id
     WHERE lower(u.email) LIKE 'student%@unibridge.example.com'
       AND sp.user_id IS NULL) AS students_missing_profiles,
    (SELECT count(*)
     FROM users AS u
     LEFT JOIN mentor_profiles AS mp ON mp.user_id = u.id
     WHERE lower(u.email) LIKE 'mentor%@unibridge.example.com'
       AND mp.user_id IS NULL) AS mentors_missing_profiles,
    (SELECT count(*)
     FROM student_profiles AS sp
     JOIN users AS u ON u.id = sp.user_id
     LEFT JOIN academic_programs AS ap ON ap.id = sp.program_id
     WHERE lower(u.email) LIKE 'student%@unibridge.example.com'
       AND (sp.program_id IS NULL OR ap.id IS NULL)) AS students_missing_programs,
    (SELECT count(*)
     FROM mentorship_requests AS mr
     JOIN users AS student ON student.id = mr.student_id
     JOIN users AS mentor ON mentor.id = mr.mentor_id
     WHERE lower(student.email) LIKE 'student%@unibridge.example.com'
       AND lower(mentor.email) LIKE 'mentor%@unibridge.example.com'
       AND (student.role <> 'student' OR mentor.role <> 'mentor')) AS invalid_demo_mentorship_roles,
    (SELECT count(*)
     FROM mentorship_sessions AS ms
     JOIN mentorship_requests AS mr ON mr.id = ms.request_id
     JOIN users AS student ON student.id = ms.student_id
     JOIN users AS mentor ON mentor.id = ms.mentor_id
     WHERE lower(student.email) LIKE 'student%@unibridge.example.com'
       AND lower(mentor.email) LIKE 'mentor%@unibridge.example.com'
       AND ((ms.student_id <> mr.student_id OR ms.mentor_id <> mr.mentor_id)
        OR mr.status NOT IN ('accepted', 'completed'))) AS invalid_mentorship_sessions,
    (SELECT count(*)
     FROM events AS e
     JOIN users AS admin ON admin.id = e.organizer_id
     WHERE e.title IN (
         'Annual Technology Conference 2027',
         'AI and Machine Learning Workshop',
         'Career Development Seminar',
         'Startup and Entrepreneurship Summit',
         'UniBridge Interdepartmental Hackathon',
         'Modern Web Development Bootcamp',
         'Alumni Networking Session',
         'Undergraduate Research Symposium',
         'Software Engineering Practices Workshop',
         'Spring University Orientation'
     )
       AND lower(admin.email) = 'admin@unibridge.example.com'
       AND e.organizer_id IS NOT NULL
       AND e.end_at <= e.start_at) AS invalid_demo_event_date_ranges,
    (SELECT count(*)
     FROM events AS e
     JOIN users AS admin ON admin.id = e.organizer_id
     WHERE e.title IN (
         'Annual Technology Conference 2027',
         'AI and Machine Learning Workshop',
         'Career Development Seminar',
         'Startup and Entrepreneurship Summit',
         'UniBridge Interdepartmental Hackathon',
         'Modern Web Development Bootcamp',
         'Alumni Networking Session',
         'Undergraduate Research Symposium',
         'Software Engineering Practices Workshop',
         'Spring University Orientation'
     )
       AND lower(admin.email) = 'admin@unibridge.example.com'
       AND e.capacity IS NOT NULL
       AND (SELECT count(*)
            FROM event_registrations AS er
            WHERE er.event_id = e.id AND er.status = 'registered') > e.capacity
    ) AS demo_events_over_capacity,
    (SELECT count(*)
     FROM reports AS r
     LEFT JOIN forum_posts AS p
       ON r.target_type = 'forum_post' AND p.id = r.target_id
     WHERE r.reason LIKE 'This development sample report%'
       AND p.id IS NULL) AS sample_reports_with_missing_posts;

SELECT 'refresh_tokens are operational data; the seed makes no changes to that table.' AS note;

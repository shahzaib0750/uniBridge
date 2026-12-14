const day = (offset, hour = 17) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};

const encodeImage = (svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const avatar = (id) => {
  const backgrounds = ["#253823", "#29354a", "#493344", "#3b3d28", "#3d2c4b", "#244246"];
  const skinTones = ["#b97852", "#d49772", "#8e5e45", "#e0aa81", "#a86e51"];
  const hairTones = ["#241b18", "#38251d", "#191d24", "#512e24", "#312b34"];
  const index = Number(id) || 0;
  const background = backgrounds[index % backgrounds.length];
  const skin = skinTones[index % skinTones.length];
  const hair = hairTones[index % hairTones.length];
  return encodeImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="${background}"/><stop offset="1" stop-color="#111820"/></linearGradient></defs><rect width="160" height="160" rx="80" fill="url(#a)"/><circle cx="126" cy="32" r="22" fill="#d9ffbd" opacity=".12"/><path d="M22 160c4-34 25-53 58-53s54 19 58 53" fill="${hair}"/><path d="M65 98h30v25H65z" fill="${skin}"/><ellipse cx="80" cy="68" rx="34" ry="40" fill="${skin}"/><path d="M46 69c-7-39 14-54 39-52 25 2 38 20 29 54l-7-25c-17 4-36-2-50-12-1 14-4 26-11 35z" fill="${hair}"/><circle cx="68" cy="71" r="2.4" fill="#30231e"/><circle cx="92" cy="71" r="2.4" fill="#30231e"/><path d="M72 86q8 6 16 0" fill="none" stroke="#754638" stroke-width="2.5" stroke-linecap="round"/><path d="M50 119q30-18 60 0l17 41H33z" fill="#7dff00" opacity=".82"/></svg>`);
};

let campusImageIndex = 0;
const campusImage = () => {
  const palettes = [
    ["#172e24", "#7dff00", "#d8e9be"], ["#152534", "#55b4ce", "#d8e9be"],
    ["#35251f", "#ffb45c", "#e9d6b7"], ["#25213b", "#b69aff", "#f0d7b0"],
    ["#153337", "#61d5b3", "#e7e4ca"], ["#31251d", "#dd9363", "#edd5ae"],
  ];
  const [base, accent, light] = palettes[campusImageIndex++ % palettes.length];
  const skyline = 285 + (campusImageIndex % 4) * 18;
  return encodeImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${base}"/><stop offset="1" stop-color="#11151b"/></linearGradient><linearGradient id="glow" x2="1" y2="1"><stop stop-color="${accent}" stop-opacity=".85"/><stop offset="1" stop-color="${light}" stop-opacity=".45"/></linearGradient></defs><rect width="960" height="600" fill="url(#sky)"/><circle cx="760" cy="145" r="105" fill="${accent}" opacity=".13"/><path d="M0 365 165 260l120 75 160-155 135 126 130-92 250 155v231H0z" fill="#111820" opacity=".8"/><path d="M${180 + campusImageIndex % 80} 600V${skyline}h390v${600 - skyline}z" fill="url(#glow)" opacity=".72"/><path d="M${230 + campusImageIndex % 80} ${skyline}l145-100 145 100" fill="none" stroke="${light}" stroke-opacity=".68" stroke-width="12"/><path d="M${245 + campusImageIndex % 80} ${skyline + 62}h340M${245 + campusImageIndex % 80} ${skyline + 145}h340M${245 + campusImageIndex % 80} ${skyline + 228}h340" stroke="#e8f4dc" stroke-opacity=".32" stroke-width="8"/><path d="M0 510q190-100 390 0t570-5v95H0z" fill="#0c1214" opacity=".8"/><text x="54" y="540" fill="#f3f5ef" font-family="Arial,sans-serif" font-size="25" letter-spacing="4" opacity=".78">UNIBRIDGE · CAMPUS</text></svg>`);
};

export const demoUniversity = {
  name: "Bahria University Lahore Campus",
  description: "A welcoming academic community where students build knowledge, confidence, and connections for the future.",
  address: "47-C, Civic Centre, Johar Town, Lahore, Punjab, Pakistan",
  established: "2000",
  campusInformation: [
    { title: "Campus hours", description: "Monday to Friday, 8:00 AM–8:00 PM; Saturday, 9:00 AM–4:00 PM." },
    { title: "Student support", description: "Visit the Student Affairs Office in the Administration Block for campus guidance." },
    { title: "Getting around", description: "The campus is accessible from Johar Town and is served by nearby public transport routes." },
  ],
};

export const demoDepartments = [
  { id: "department-cs", name: "Computer Science", description: "Build the software, systems, and intelligent tools shaping tomorrow.", students: 420, programs: ["BS Computer Science", "MS Computer Science"], category: "Technology", visual: "⌘", image: campusImage("photo-1519389950473-47ba0277781c") },
  { id: "department-se", name: "Software Engineering", description: "Learn to design, build, test, and maintain dependable software products.", students: 365, programs: ["BS Software Engineering", "MS Software Engineering"], category: "Technology", visual: "</>", image: campusImage("photo-1498050108023-c5249f4df085") },
  { id: "department-ee", name: "Electrical Engineering", description: "Explore electronics, energy systems, communications, and embedded design.", students: 290, programs: ["BE Electrical Engineering", "MS Electrical Engineering"], category: "Engineering", visual: "ϟ", image: campusImage("photo-1518770660439-4636190af475") },
  { id: "department-ba", name: "Business Administration", description: "Develop practical leadership, finance, marketing, and entrepreneurship skills.", students: 510, programs: ["BBA", "MBA", "BS Accounting & Finance"], category: "Business", visual: "↗", image: campusImage("photo-1521737711867-e3b97375f902") },
  { id: "department-me", name: "Mechanical Engineering", description: "Turn ideas into machines and systems through design, materials, and manufacturing.", students: 245, programs: ["BE Mechanical Engineering", "MS Mechanical Engineering"], category: "Engineering", visual: "⚙", image: campusImage("photo-1581091226825-a6a2a5aee158") },
  { id: "department-ce", name: "Civil Engineering", description: "Shape resilient communities through structures, transport, and sustainable infrastructure.", students: 280, programs: ["BE Civil Engineering", "MS Civil Engineering"], category: "Engineering", visual: "⌂", image: campusImage("photo-1486406146926-c627a92ad1ab") },
  { id: "department-psy", name: "Psychology", description: "Understand human behaviour, wellbeing, and the science behind how people thrive.", students: 210, programs: ["BS Psychology", "MS Clinical Psychology"], category: "Social Sciences", visual: "◉", image: campusImage("photo-1529156069898-49953e39b3ac") },
  { id: "department-media", name: "Media Studies", description: "Create thoughtful stories across journalism, film, digital media, and communication.", students: 195, programs: ["BS Media Studies", "MS Media Studies"], category: "Arts & Media", visual: "▶", image: campusImage("photo-1492619375914-88005aa9e8fb") },
];

export const demoSocieties = [
  { id: "society-computing", name: "Computing Society", description: "A friendly space for coding sessions, product demos, and technology talks.", category: "Technology", members: 186, visual: "⌘", image: campusImage("photo-1519389950473-47ba0277781c") },
  { id: "society-robotics", name: "Robotics Society", description: "Prototype robots, explore automation, and compete in hands-on challenges.", category: "Technology", members: 92, visual: "⚙", image: campusImage("photo-1485827404703-89b55fcc595e") },
  { id: "society-entrepreneurship", name: "Entrepreneurship Society", description: "Meet founders, test ideas, and learn how to take a project from concept to launch.", category: "Professional", members: 128, visual: "↗", image: campusImage("photo-1556761175-b413da4baf72") },
  { id: "society-literary", name: "Literary Society", description: "Share writing, host readings, and make room for stories and thoughtful conversation.", category: "Arts & Culture", members: 74, visual: "✎", image: campusImage("photo-1455390582262-044cdead277a") },
  { id: "society-debating", name: "Debating Society", description: "Build confidence in public speaking, research, and respectful argument.", category: "Arts & Culture", members: 88, visual: "◈", image: campusImage("photo-1475721027785-f74eccf877e2") },
  { id: "society-sports", name: "Sports Society", description: "Bring students together through friendly tournaments, fitness, and team spirit.", category: "Sports", members: 214, visual: "⚽", image: campusImage("photo-1461896836934-ffe607ba8211") },
  { id: "society-photography", name: "Photography Society", description: "Explore visual storytelling, photo walks, and creative campus exhibitions.", category: "Arts & Culture", members: 67, visual: "◉", image: campusImage("photo-1452587925148-ce544e77e70d") },
  { id: "society-service", name: "Community Service Society", description: "Plan practical volunteer projects that support neighbours and local communities.", category: "Community", members: 103, visual: "♡", image: campusImage("photo-1531206715517-5c0ba140b2b8") },
];

const studentRows = [
  ["Ayesha Khan", "Computer Science", 6, ["Python", "UI design", "React"], ["AI", "Design systems"], "Building accessible student tools and always up for a thoughtful product critique."],
  ["Hamza Ali", "Software Engineering", 7, ["Java", "Testing", "Git"], ["Open source", "Startups"], "Enjoys turning rough ideas into maintainable software with a collaborative team."],
  ["Zara Malik", "Business Administration", 5, ["Market research", "Excel", "Writing"], ["Entrepreneurship", "Reading"], "Curious about how local businesses grow and how teams make better decisions."],
  ["Bilal Ahmed", "Electrical Engineering", 8, ["Arduino", "MATLAB", "Circuit design"], ["Renewable energy", "Robotics"], "Working on a low-cost energy monitoring prototype for the senior design project."],
  ["Noor Fatima", "Psychology", 4, ["Research", "Interviewing", "SPSS"], ["Wellbeing", "Education"], "Interested in student wellbeing and evidence-based ways to make support more accessible."],
  ["Usman Raza", "Mechanical Engineering", 6, ["CAD", "3D printing", "Materials"], ["Motorsport", "Making"], "Likes practical design challenges and sharing workshop tips with new students."],
  ["Hira Shah", "Media Studies", 7, ["Video editing", "Photography", "Storytelling"], ["Documentary", "Culture"], "Telling human stories through short films and community-focused media."],
  ["Daniyal Iqbal", "Civil Engineering", 5, ["AutoCAD", "Surveying", "Structural analysis"], ["Sustainability", "Architecture"], "Exploring sustainable materials and thoughtful urban design in Lahore."],
  ["Mariam Siddiqui", "Computer Science", 8, ["Machine learning", "Python", "Data analysis"], ["NLP", "Mentoring"], "Senior project explores language technology for regional learning resources."],
  ["Saad Mahmood", "Software Engineering", 4, ["JavaScript", "Figma", "HTML/CSS"], ["Web apps", "Gaming"], "Designs and builds small web projects to learn by shipping."],
  ["Iqra Javed", "Business Administration", 7, ["Financial modelling", "Accounting", "Research"], ["Fintech", "Career growth"], "Interested in responsible finance and helping peers prepare for internships."],
  ["Rayyan Tariq", "Electrical Engineering", 6, ["Embedded systems", "C++", "Sensors"], ["IoT", "Automation"], "Building sensor projects and learning to explain engineering simply."],
  ["Eman Qureshi", "Psychology", 6, ["Counselling skills", "Research", "Public speaking"], ["Mental health", "Volunteering"], "A peer-support volunteer who enjoys creating welcoming spaces for students."],
  ["Taha Farooq", "Mechanical Engineering", 8, ["SolidWorks", "Simulation", "Prototyping"], ["Product design", "Cycling"], "Senior design student who likes mentoring juniors through their first CAD project."],
  ["Laiba Noor", "Media Studies", 5, ["Copywriting", "Premiere Pro", "Social media"], ["Journalism", "Photography"], "Writes campus features and experiments with documentary storytelling."],
  ["Omar Hassan", "Civil Engineering", 7, ["Revit", "Project planning", "GIS"], ["Transport", "Climate"], "Interested in safer streets and climate-resilient neighbourhoods."],
  ["Sana Rauf", "Computer Science", 3, ["Java", "Problem solving", "SQL"], ["Cybersecurity", "Chess"], "New to the department, learning the fundamentals and looking for study partners."],
  ["Ahmed Waseem", "Software Engineering", 8, ["Cloud basics", "Node.js", "Leadership"], ["DevOps", "Mentorship"], "Enjoys sharing practical lessons from team projects and internship applications."],
  ["Mehwish Aslam", "Business Administration", 3, ["Presentation", "Communication", "Excel"], ["Marketing", "Design"], "Exploring brand strategy and enjoys collaborating on student-led campaigns."],
  ["Arham Siddiqui", "Electrical Engineering", 4, ["PCB design", "Python", "Electronics"], ["Drones", "Renewables"], "Learning electronics by building, testing, and documenting small prototypes."],
  ["Nida Pervez", "Psychology", 8, ["Qualitative research", "SPSS", "Writing"], ["Development", "Wellbeing"], "Final-year student interested in youth development and community mental health."],
  ["Faraz Sheikh", "Mechanical Engineering", 3, ["Sketching", "CAD", "Workshop safety"], ["Automotive", "Robotics"], "Likes understanding how everyday products are designed and manufactured."],
  ["Anaya Hussain", "Media Studies", 8, ["Motion graphics", "Editing", "Research"], ["Film", "Digital storytelling"], "Final-year producer focused on documentary and responsible storytelling."],
  ["Kashif Nadeem", "Civil Engineering", 4, ["Materials testing", "AutoCAD", "Teamwork"], ["Structures", "Community"], "Building strong fundamentals and volunteering on campus sustainability activities."],
];

export const demoStudents = studentRows.map(([name, department, semester, skills, interests, bio], index) => ({
  id: `demo-student-${index + 1}`,
  fullName: name,
  name,
  email: `${name.toLowerCase().replaceAll(" ", ".")}@demo.unibridge.edu`,
  department,
  semester,
  academicYear: semester >= 7 ? "Senior year" : semester >= 4 ? "Intermediate year" : "Junior year",
  skills,
  interests,
  bio,
  avatar: avatar((index % 70) + 1),
  isSenior: semester >= 7,
  isDemo: true,
}));

export const demoMentors = demoStudents.filter((student) => student.isSenior).slice(0, 10).map((student, index) => ({
  ...student,
  expertise: [
    ["Machine learning projects", "Research planning", "Final-year project guidance"],
    ["Software testing", "Technical interviews", "Team projects"],
    ["Career planning", "Academic writing", "Portfolio reviews"],
    ["Embedded systems", "Electronics labs", "Senior design"],
    ["Student wellbeing", "Research methods", "Peer support"],
    ["Mechanical design", "CAD workflows", "Prototyping"],
    ["Media production", "Digital portfolios", "Storytelling"],
    ["Civil design", "Internship preparation", "Project planning"],
    ["Internship preparation", "Open-source projects", "Study planning"],
    ["Cloud fundamentals", "Team leadership", "Software careers"],
  ][index],
  experience: `${index + 2} years of project, society, and peer-support experience`,
  availability: index % 4 === 3 ? "Limited" : "Available",
  isDemo: true,
}));

const eventRows = [
  { id: "demo-event-1", title: "Campus Innovation Showcase", category: "Academic", venue: "Main Auditorium", date: day(5, 10), description: "Explore student-built prototypes, research posters, and practical projects from across campus.", image: campusImage("photo-1523580494863-6f3031224c94"), organizer: "Office of Student Affairs" },
  { id: "demo-event-2", title: "Careers in Emerging Technology", category: "Career", venue: "Innovation Lab", date: day(8, 14), description: "A panel of alumni shares practical advice on early careers in software, data, and product teams.", image: campusImage("photo-1521737711867-e3b97375f902"), organizer: "Career Development Centre" },
  { id: "demo-event-3", title: "Lahore Culture Week", category: "Culture", venue: "Central Courtyard", date: day(12, 11), description: "Celebrate local art, food, music, and the many cultures that make up our student community.", image: campusImage("photo-1517457373958-b7bdd4587205"), organizer: "Literary Society" },
  { id: "demo-event-4", title: "Interdepartmental Futsal Cup", category: "Sports", venue: "Campus Sports Ground", date: day(16, 16), description: "Bring your team spirit for an afternoon of friendly futsal fixtures and campus cheer.", image: campusImage("photo-1461896836934-ffe607ba8211"), organizer: "Sports Society" },
  { id: "demo-event-5", title: "Research Writing Workshop", category: "Academic", venue: "Learning Resource Centre", date: day(20, 13), description: "Practice shaping a focused research question, finding credible sources, and citing your work.", image: campusImage("photo-1455390582262-044cdead277a"), organizer: "Faculty Research Office" },
  { id: "demo-event-6", title: "Student Startup Pitch Night", category: "Career", venue: "Seminar Hall B", date: day(24, 17), description: "Student teams present early-stage ideas and get constructive feedback from local founders.", image: campusImage("photo-1556761175-b413da4baf72"), organizer: "Entrepreneurship Society" },
  { id: "demo-event-7", title: "Photography Walk: Old Lahore", category: "Culture", venue: "Campus Main Gate", date: day(28, 9), description: "A guided photo walk focused on architecture, everyday details, and respectful storytelling.", image: campusImage("photo-1452587925148-ce544e77e70d"), organizer: "Photography Society" },
  { id: "demo-event-8", title: "Community Service Saturday", category: "Community", venue: "Student Affairs Office", date: day(33, 8), description: "Join fellow students for a locally coordinated volunteer morning and community clean-up.", image: campusImage("photo-1531206715517-5c0ba140b2b8"), organizer: "Community Service Society" },
  { id: "demo-event-9", title: "Robotics Build-a-thon", category: "Technology", venue: "Engineering Workshop", date: day(38, 10), description: "Form a small team, prototype a simple robot, and share what you learned at the end of the day.", image: campusImage("photo-1485827404703-89b55fcc595e"), organizer: "Robotics Society" },
  { id: "demo-event-10", title: "End-of-Term Open Mic", category: "Culture", venue: "Student Lounge", date: day(44, 18), description: "An easygoing evening of poetry, acoustic sets, comedy, and creative campus performances.", image: campusImage("photo-1501386761578-eac5c94b800a"), organizer: "Literary Society" },
];

export const demoEvents = eventRows.map((event) => ({
  ...event,
  location: event.venue,
  time: new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(event.date)),
  isDemo: true,
}));

const opportunityRows = [
  { id: "demo-opportunity-1", type: "scholarship", title: "Bahria Merit Support Award", organization: "Student Financial Support Office", deadline: day(18, 23).slice(0, 10), description: "Need-aware tuition support for continuing students with a strong academic record.", requirements: "Enrolled undergraduate students; recent transcript and a short statement of need required.", image: campusImage("photo-1523050854058-8df90110c9f1") },
  { id: "demo-opportunity-2", type: "scholarship", title: "Women in Technology Bursary", organization: "Pakistan Digital Futures Network", deadline: day(25, 23).slice(0, 10), description: "A learning bursary supporting women pursuing computing and engineering degrees.", requirements: "Women enrolled in a computing or engineering program; include a one-page motivation statement.", image: campusImage("photo-1523240795612-9a054b0db644") },
  { id: "demo-opportunity-3", type: "scholarship", title: "Community Leadership Grant", organization: "Lahore Youth Foundation", deadline: day(31, 23).slice(0, 10), description: "Small education grants for students leading meaningful community or campus initiatives.", requirements: "Share a short project overview, expected impact, and faculty reference.", image: campusImage("photo-1523580494863-6f3031224c94") },
  { id: "demo-opportunity-4", type: "scholarship", title: "Future Engineers Scholarship", organization: "Pakistan Engineering Council - Student Programme", deadline: day(39, 23).slice(0, 10), description: "Merit-based support for engineering students with an interest in practical innovation.", requirements: "Engineering undergraduate with a minimum 3.2 CGPA and a project portfolio.", image: campusImage("photo-1581091226825-a6a2a5aee158") },
  { id: "demo-opportunity-5", type: "internship", title: "Frontend Engineering Intern", organization: "Northstar Labs Lahore", deadline: day(12, 23).slice(0, 10), description: "Work with a product team on accessible interfaces, component libraries, and quality checks.", requirements: "Comfort with HTML, CSS, JavaScript, and a willingness to learn in a team.", image: campusImage("photo-1498050108023-c5249f4df085") },
  { id: "demo-opportunity-6", type: "internship", title: "Business Insights Intern", organization: "Crescent Consumer Group", deadline: day(21, 23).slice(0, 10), description: "Support customer research, market summaries, and clear presentations for business teams.", requirements: "Business or economics student; confident with spreadsheets and written summaries.", image: campusImage("photo-1521737711867-e3b97375f902") },
  { id: "demo-opportunity-7", type: "internship", title: "Electrical Design Intern", organization: "VoltEdge Engineering", deadline: day(29, 23).slice(0, 10), description: "Assist engineers with documentation, component research, and supervised prototype testing.", requirements: "Electrical engineering student with basic circuit and measurement knowledge.", image: campusImage("photo-1518770660439-4636190af475") },
  { id: "demo-opportunity-8", type: "internship", title: "Digital Storytelling Intern", organization: "CityScope Media", deadline: day(36, 23).slice(0, 10), description: "Help plan short-form campus and community stories across video and social channels.", requirements: "Media student with a small editing, writing, or photography portfolio.", image: campusImage("photo-1492619375914-88005aa9e8fb") },
  { id: "demo-opportunity-9", type: "competition", title: "Lahore Student Product Challenge", organization: "Punjab Innovation Hub", deadline: day(15, 23).slice(0, 10), description: "Pitch a practical product idea that addresses a real student or community need.", requirements: "Teams of two to five current university students; idea-stage entries welcome.", image: campusImage("photo-1556761175-b413da4baf72") },
  { id: "demo-opportunity-10", type: "competition", title: "Green Campus Design Sprint", organization: "Pakistan Sustainable Cities Forum", deadline: day(27, 23).slice(0, 10), description: "Design a measurable, affordable improvement for a more sustainable campus.", requirements: "Open to all departments; submit a short concept note and team details.", image: campusImage("photo-1497366754035-f200968a6e72") },
  { id: "demo-opportunity-11", type: "competition", title: "Inter-University Robotics League", organization: "Robotics Pakistan", deadline: day(42, 23).slice(0, 10), description: "Build and demonstrate a small autonomous robot in a collaborative student challenge.", requirements: "Teams of up to four students; working prototype required for the final round.", image: campusImage("photo-1485827404703-89b55fcc595e") },
  { id: "demo-opportunity-12", type: "research", title: "Undergraduate Research Assistant", organization: "Centre for Applied Data Studies", deadline: day(19, 23).slice(0, 10), description: "Assist a faculty team with data preparation, literature review, and research documentation.", requirements: "Computing or statistics student; introductory Python or R and careful written work.", image: campusImage("photo-1532094349884-543bc11b234d") },
  { id: "demo-opportunity-13", type: "research", title: "Urban Mobility Research Fellowship", organization: "Lahore Urban Lab", deadline: day(34, 23).slice(0, 10), description: "Contribute to a student research group studying safe and accessible urban travel.", requirements: "Civil engineering, psychology, or social science student; research interest required.", image: campusImage("photo-1519608487953-e999c86e7455") },
  { id: "demo-opportunity-14", type: "graduate", title: "Graduate Trainee - Digital Operations", organization: "Nexa Services Pakistan", deadline: day(48, 23).slice(0, 10), description: "A rotational early-career programme introducing graduates to product and operations teams.", requirements: "Final-year student or recent graduate with strong communication and analytical skills.", image: campusImage("photo-1522071820081-009f0129c71c") },
  { id: "demo-opportunity-15", type: "graduate", title: "Associate Engineer Development Programme", organization: "PakBuild Infrastructure", deadline: day(55, 23).slice(0, 10), description: "Structured graduate development with supervised assignments across engineering projects.", requirements: "Final-year engineering student or recent graduate; role-specific degree required.", image: campusImage("photo-1486406146926-c627a92ad1ab") },
];

export const demoOpportunities = opportunityRows.map((opportunity) => ({
  ...opportunity,
  eligibility: opportunity.requirements,
  isDemo: true,
}));

const postRows = [
  ["How are you planning your final-year project?", "I am starting to shortlist ideas and would love advice on choosing a scope that is ambitious but achievable in two semesters.", "Academic", 8, 14],
  ["Good quiet study spots on campus?", "Looking for places to focus between classes, especially in the afternoon. What works well for you?", "Campus life", 4, 9],
  ["Tips for a first software internship interview", "I have my first technical interview next week. What should I practise besides the usual data structures questions?", "Career", 11, 18],
  ["Share your favourite beginner-friendly Python resources", "A classmate is new to coding. Which tutorials helped you understand the basics without too much jargon?", "Technology", 3, 7],
  ["Anyone interested in a weekend robotics team?", "We are hoping to form a small mixed-discipline team for the upcoming student build challenge.", "Societies", 7, 12],
  ["How do you balance a part-time role and classes?", "Would appreciate practical routines from anyone balancing coursework, a job, and some downtime.", "Student life", 9, 15],
  ["Research poster formatting advice", "Our group is preparing its first poster. What layout choices made your research easier to follow?", "Academic", 5, 8],
  ["Photography walk around Lahore this month", "Looking for accessible routes and ideas for respectful street photography with classmates.", "Arts & culture", 6, 10],
  ["Scholarship application checklist", "I am putting together a merit award application. What documents do you usually prepare ahead of time?", "Opportunities", 13, 21],
  ["Civil engineering study group for structures", "Would anyone in semesters 4–6 like to meet weekly and work through structural analysis problems together?", "Academic", 2, 5],
  ["What makes a useful student portfolio?", "For computing and media students: what projects or context helped your portfolio feel clear to reviewers?", "Career", 10, 17],
  ["Favourite campus society event so far?", "Tell us about an event that helped you meet people or learn something new this semester.", "Campus life", 8, 11],
  ["Peer support ideas for exam season", "What small, realistic things have helped you or your friends manage stress during finals?", "Wellbeing", 12, 24],
  ["Recommendations for learning Figma together", "I know the basics and want to practise with others. Any good small project prompts for beginners?", "Technology", 5, 8],
  ["Volunteer opportunities for first-year students", "I would like to get involved locally but can only commit a few hours each month. Where should I start?", "Community", 7, 13],
];

export const demoPosts = postRows.map(([title, content, category, likes, comments], index) => ({
  id: `demo-post-${index + 1}`,
  title,
  content,
  category,
  authorName: demoStudents[(index * 3) % demoStudents.length].fullName,
  authorId: demoStudents[(index * 3) % demoStudents.length].id,
  authorAvatar: demoStudents[(index * 3) % demoStudents.length].avatar,
  date: day(-(index % 12), 12 + index % 7),
  likes,
  comments,
  commentItems: [
    { authorName: demoStudents[(index + 1) % demoStudents.length].fullName, content: "Thanks for raising this. Sharing what worked for me in case it helps someone else too." },
    { authorName: demoStudents[(index + 4) % demoStudents.length].fullName, content: "I would be interested in joining. Let me know when you have a time in mind." },
  ],
  isDemo: true,
}));

export const demoMentorshipRequests = [
  { id: "demo-request-1", studentName: "Sana Rauf", otherStudentName: "Mariam Siddiqui", requestType: "Sent mentorship request", message: "I would appreciate guidance on choosing a final-year project topic.", status: "pending", received: false, mentorId: "demo-student-9", date: day(-1, 10), isDemo: true },
  { id: "demo-request-2", studentName: "Ahmed Waseem", otherStudentName: "Hamza Ali", requestType: "Received mentorship request", message: "Could you share advice on preparing for a first software internship?", status: "pending", received: true, mentorId: "demo-student-2", date: day(-2, 12), isDemo: true },
  { id: "demo-request-3", studentName: "Bilal Ahmed", otherStudentName: "Rayyan Tariq", requestType: "Sent mentorship request", message: "I am looking for feedback on my embedded systems project.", status: "accepted", received: false, mentorId: "demo-student-12", date: day(-5, 14), isDemo: true },
  { id: "demo-request-4", studentName: "Taha Farooq", otherStudentName: "Usman Raza", requestType: "Received mentorship request", message: "I would love a few pointers for my first CAD portfolio.", status: "accepted", received: true, mentorId: "demo-student-6", date: day(-8, 9), isDemo: true },
  { id: "demo-request-5", studentName: "Eman Qureshi", otherStudentName: "Nida Pervez", requestType: "Sent mentorship request", message: "Could you recommend good research methods reading?", status: "declined", received: false, mentorId: "demo-student-21", date: day(-12, 16), isDemo: true },
];

export const demoNotifications = [
  { id: "demo-notification-1", type: "mentorship", title: "Mentorship request received", message: "Ahmed Waseem would like advice about internship preparation.", date: day(-0, 9), is_read: false, href: "/pages/mentorship/my-requests.html" },
  { id: "demo-notification-2", type: "event", title: "Campus Innovation Showcase", message: "Registration is open for next week's student project showcase.", date: day(-0, 8), is_read: false, href: "/pages/events/events.html" },
  { id: "demo-notification-3", type: "scholarship", title: "Merit award deadline approaching", message: "The Bahria Merit Support Award closes soon. Review eligibility and required documents.", date: day(-1, 15), is_read: false, href: "/pages/opportunities/scholarships.html" },
  { id: "demo-notification-4", type: "forum", title: "New reply to your discussion", message: "A student shared a helpful resource in the final-year project discussion.", date: day(-1, 11), is_read: true, href: "/pages/forum/forum.html" },
  { id: "demo-notification-5", type: "connection", title: "A new student connection", message: "Ayesha Khan is also interested in design systems and student projects.", date: day(-2, 13), is_read: true, href: "/pages/student/students.html" },
];

export const demoConversations = [
  {
    id: "demo-conversation-1",
    name: "Ayesha Khan",
    avatar: demoStudents[0].avatar,
    preview: "I found a great resource for the project brief.",
    time: "9:42 AM",
    unread: 2,
    messages: [
      { sender: "them", text: "Hey! Are you still working on the student project brief?", time: "9:31 AM" },
      { sender: "me", text: "Yes, I am gathering a few examples this morning.", time: "9:36 AM" },
      { sender: "them", text: "I found a great resource for the project brief.", time: "9:42 AM" },
    ],
  },
  {
    id: "demo-conversation-2",
    name: "Mariam Siddiqui",
    avatar: demoStudents[8].avatar,
    preview: "Happy to review your topic outline.",
    time: "Yesterday",
    unread: 0,
    messages: [
      { sender: "me", text: "Would you have time to share some final-year project advice?", time: "Yesterday" },
      { sender: "them", text: "Happy to review your topic outline.", time: "Yesterday" },
    ],
  },
  {
    id: "demo-conversation-3",
    name: "Hamza Ali",
    avatar: demoStudents[1].avatar,
    preview: "Are you joining the study group on Friday?",
    time: "Mon",
    unread: 1,
    messages: [
      { sender: "them", text: "Are you joining the study group on Friday?", time: "Mon" },
      { sender: "me", text: "I should be able to make it. What time?", time: "Mon" },
    ],
  },
  {
    id: "demo-conversation-4",
    name: "Noor Fatima",
    avatar: demoStudents[4].avatar,
    preview: "Thanks for sharing those wellbeing resources.",
    time: "Sun",
    unread: 0,
    messages: [
      { sender: "me", text: "I came across these student support resources.", time: "Sun" },
      { sender: "them", text: "Thanks for sharing those wellbeing resources.", time: "Sun" },
    ],
  },
  {
    id: "demo-conversation-5",
    name: "Bilal Ahmed",
    avatar: demoStudents[3].avatar,
    preview: "We can compare the sensor readings tomorrow.",
    time: "Dec 10",
    unread: 0,
    messages: [
      { sender: "them", text: "We can compare the sensor readings tomorrow.", time: "Dec 10" },
    ],
  },
];

export const demoContacts = [
  { id: "contact-student-affairs", name: "Student Affairs Office", description: "Campus life, student support, societies, and general student guidance.", email: "student.affairs@bahria.demo.edu.pk", phone: "+92 42 111 111 028", hours: "Monday–Friday, 9:00 AM–4:00 PM", visual: "✦" },
  { id: "contact-admissions", name: "Admissions Office", description: "Programme information, application guidance, and admission enquiries.", email: "admissions.lhr@bahria.demo.edu.pk", phone: "+92 42 111 111 028", hours: "Monday–Friday, 9:00 AM–3:30 PM", visual: "↗" },
  { id: "contact-library", name: "Learning Resource Centre", description: "Library access, study resources, research support, and quiet study spaces.", email: "library.lhr@bahria.demo.edu.pk", phone: "+92 42 111 111 029", hours: "Monday–Saturday, 8:00 AM–8:00 PM", visual: "▤" },
  { id: "contact-careers", name: "Career Development Centre", description: "Career planning, CV reviews, employer events, and internship guidance.", email: "careers.lhr@bahria.demo.edu.pk", phone: "+92 42 111 111 030", hours: "Monday–Friday, 9:00 AM–4:00 PM", visual: "⌁" },
];

export const demoCampusInformation = demoUniversity.campusInformation;

export const demoAdminMetrics = {
  totalUsers: 2486,
  activeUsers: 2314,
  eventCount: demoEvents.length,
  opportunityCount: demoOpportunities.length,
  recentActivity: [
    { description: "Campus Innovation Showcase published by Student Affairs." },
    { description: "A new student discussion was added to the academic forum." },
    { description: "The Future Engineers Scholarship listing was updated." },
  ],
};

export const demoReports = [
  { id: "demo-report-1", postId: "demo-post-3", title: "Interview advice thread", reason: "Possible duplicate", status: "Under review" },
  { id: "demo-report-2", postId: "demo-post-13", title: "Exam season peer support", reason: "Needs moderator review", status: "New" },
];

export function formatDemoDate(value, options = { dateStyle: "medium" }) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "Date to be confirmed" : new Intl.DateTimeFormat("en", options).format(date);
}

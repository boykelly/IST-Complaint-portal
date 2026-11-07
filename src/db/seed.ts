import bcrypt from 'bcryptjs';
import { db } from './index.ts';
import {
  academicPeriods,
  complaintCategories,
  programmes,
  roles,
  settings,
  users,
} from './schema.ts';
import { eq } from 'drizzle-orm';

export const ALL_PERMISSIONS = [
  'view_complaints',
  'assign_complaints',
  'change_status',
  'respond_complaints',
  'add_internal_notes',
  'export_reports',
  'record_paper_complaint',
  'manage_categories',
  'manage_programmes',
  'manage_users',
  'manage_roles',
  'manage_settings',
] as const;

export async function seedDatabase() {
  console.log('[Seed] Checking database initialization status...');

  // 1. Seed Roles
  const existingRoles = await db.select().from(roles);
  let adminRoleId: number | undefined;

  if (existingRoles.length === 0) {
    console.log('[Seed] Seeding default roles...');
    const insertedRoles = await db
      .insert(roles)
      .values([
        {
          name: 'Administrator',
          description: 'Full administrative access across all complaints, users, roles, and settings.',
          permissions: [...ALL_PERMISSIONS],
          isSystem: true,
        },
        {
          name: 'Head of Department',
          description: 'View all complaints, assign reviewers, change statuses, send official responses, view analytics and exports.',
          permissions: [
            'view_complaints',
            'assign_complaints',
            'change_status',
            'respond_complaints',
            'add_internal_notes',
            'export_reports',
            'record_paper_complaint',
          ],
          isSystem: true,
        },
        {
          name: 'Secretary',
          description: 'Search complaints, record paper complaints, assign to reviewers, send public responses, request missing info, and print forms.',
          permissions: [
            'view_complaints',
            'assign_complaints',
            'respond_complaints',
            'record_paper_complaint',
            'add_internal_notes',
          ],
          isSystem: true,
        },
        {
          name: 'Reviewer / Lecturer',
          description: 'View complaints assigned to them, add internal investigation notes, send responses, and propose status updates.',
          permissions: [
            'view_complaints',
            'change_status',
            'respond_complaints',
            'add_internal_notes',
          ],
          isSystem: true,
        },
      ])
      .returning();

    const adminRole = insertedRoles.find((r) => r.name === 'Administrator');
    adminRoleId = adminRole?.id;
  } else {
    const adminRole = existingRoles.find((r) => r.name === 'Administrator');
    adminRoleId = adminRole?.id;
  }

  // 2. Seed Settings
  const existingSettings = await db.select().from(settings);
  if (existingSettings.length === 0) {
    console.log('[Seed] Seeding default institutional settings...');
    await db.insert(settings).values([
      {
        key: 'institution_name',
        value: 'ACCRA TECHNICAL UNIVERSITY',
        description: 'University name displayed in headers, PDFs, and official notices.',
      },
      {
        key: 'department_name',
        value: 'INFORMATION SYSTEMS DEPARTMENT',
        description: 'Department name displayed in portal headings and forms.',
      },
      {
        key: 'portal_title',
        value: 'ATU Information Systems Complaint Portal',
        description: 'Web application header brand title.',
      },
      {
        key: 'institution_logo_url',
        value: '',
        description: 'Custom URL or base64 data for ATU logo. When empty, standard monogram is rendered.',
      },
      {
        key: 'privacy_notice',
        value:
          'The Information Systems and Technology Department (IST Department) of Accra Technical University collects complaint details solely to investigate and resolve student academic and administrative issues. Submitted statements and evidence are held in strict academic confidence in accordance with ATU student data governance standards and accessible only by designated departmental officers.',
        description: 'Privacy policy displayed on public complaint submission and tracking pages.',
      },
      {
        key: 'contact_email',
        value: 'ist@atu.edu.gh',
        description: 'Departmental support inquiry email.',
      },
      {
        key: 'contact_phone',
        value: '+233 (0) 302 683 490',
        description: 'Departmental office telephone number.',
      },
      {
        key: 'email_provider_configured',
        value: 'false',
        description: 'Whether SMTP/Sendgrid is configured for student dispatch.',
      },
    ]);
  }

  // 3. Seed Complaint Categories
  const existingCats = await db.select().from(complaintCategories);
  if (existingCats.length === 0) {
    console.log('[Seed] Seeding complaint categories...');
    await db.insert(complaintCategories).values([
      {
        key: 'CONT_ASS',
        name: 'Continuous Assessment',
        description: 'Quizzes, assignments, interim class tests, and lab assessments.',
        active: true,
        sortOrder: 1,
      },
      {
        key: 'MIDSEM',
        name: 'Mid-Semester',
        description: 'Mid-semester examination attendance, marks entry, or script query.',
        active: true,
        sortOrder: 2,
      },
      {
        key: 'END_OF_SEM',
        name: 'End of Semester',
        description: 'Final examination result slips, grade publication, or missing paper.',
        active: true,
        sortOrder: 3,
      },
      {
        key: 'OTHERS',
        name: 'Others',
        description: 'Other academic or administrative matters requiring text specification.',
        active: true,
        sortOrder: 4,
      },
      {
        key: 'REGISTRATION',
        name: 'Course Registration & Portal Indexing',
        description: 'Portal course registration bottlenecks, indexing, and credit load limits.',
        active: true,
        sortOrder: 5,
      },
      {
        key: 'LECTURER',
        name: 'Lecturer & Academic Interaction',
        description: 'Lecturer-related instructional or communication complaints.',
        active: true,
        sortOrder: 6,
      },
      {
        key: 'ACADEMIC_RECORD',
        name: 'Academic Record & Transcript',
        description: 'Transcript grade discrepancies, prerequisite flags, and credit tally.',
        active: true,
        sortOrder: 7,
      },
    ]);
  }

  // 4. Seed Programmes
  const existingProgrammes = await db.select().from(programmes);
  if (existingProgrammes.length === 0) {
    console.log('[Seed] Seeding programmes...');
    await db.insert(programmes).values([
      {
        code: 'BTECH-IST',
        name: 'BTech Information Science and Technology',
        department: 'Information Systems and Technology Department',
        active: true,
        sortOrder: 1,
      },
      {
        code: 'BTECH-CS',
        name: 'BTech Computer Science',
        department: 'Information Systems and Technology Department',
        active: true,
        sortOrder: 2,
      },
      {
        code: 'HND-CS',
        name: 'HND Computer Science',
        department: 'Information Systems and Technology Department',
        active: true,
        sortOrder: 3,
      },
      {
        code: 'DIP-IT',
        name: 'Diploma in Information Technology',
        department: 'Information Systems and Technology Department',
        active: true,
        sortOrder: 4,
      },
    ]);
  }

  // 5. Seed Academic Periods
  const existingPeriods = await db.select().from(academicPeriods);
  if (existingPeriods.length === 0) {
    console.log('[Seed] Seeding academic periods...');
    const levels = ['Level 100', 'Level 200', 'Level 300', 'Level 400'];
    const sems = ['First Semester', 'Second Semester'];
    const values = [];
    let order = 1;
    for (const lvl of levels) {
      for (const sem of sems) {
        values.push({
          year: '2025/2026',
          level: lvl,
          semester: sem,
          active: true,
          sortOrder: order++,
        });
      }
    }
    await db.insert(academicPeriods).values(values);
  }

  // 6. Bootstrap Initial Administrator if no users exist
  const existingUsers = await db.select().from(users);
  if (existingUsers.length === 0) {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@atu.edu.gh';
    const initialPass = process.env.ADMIN_INITIAL_PASSWORD || 'AdminATU2026!';
    console.log(`[Seed] Bootstrapping initial administrator: ${adminEmail}`);

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(initialPass, salt);

    await db.insert(users).values({
      email: adminEmail.toLowerCase().trim(),
      name: 'System Administrator',
      phone: '+233 24 000 0000',
      passwordHash,
      roleId: adminRoleId,
      roleName: 'Administrator',
      active: true,
      mustChangePassword: true, // Forces password change on first sign-in
    });

    // Also seed a sample Head of Department and Secretary for quick testing
    const hodRole = existingRoles.find((r) => r.name === 'Head of Department') || { id: 2 };
    const secRole = existingRoles.find((r) => r.name === 'Secretary') || { id: 3 };

    const hodPass = await bcrypt.hash('StaffATU2026!', salt);
    await db.insert(users).values([
      {
        email: 'hod.isd@atu.edu.gh',
        name: 'Dr. Kwame Mensah (HOD)',
        phone: '+233 24 111 2233',
        passwordHash: hodPass,
        roleId: typeof hodRole.id === 'number' ? hodRole.id : undefined,
        roleName: 'Head of Department',
        active: true,
        mustChangePassword: false,
      },
      {
        email: 'secretary.isd@atu.edu.gh',
        name: 'Abena Osei (Secretary)',
        phone: '+233 24 444 5566',
        passwordHash: hodPass,
        roleId: typeof secRole.id === 'number' ? secRole.id : undefined,
        roleName: 'Secretary',
        active: true,
        mustChangePassword: false,
      },
    ]);

    console.log('[Seed] Database initialization complete.');
  } else {
    console.log('[Seed] Administrator account already exists. Skipping bootstrap.');
  }
}

// Allow direct CLI execution: node --loader tsx src/db/seed.ts
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase()
    .then(() => {
      console.log('Seed finished successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

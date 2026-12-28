import { PrismaClient, OrgStatus, OrgPlan, UserStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { seedLocations } from './seedLocations';

const prisma = new PrismaClient();

async function main() {
  console.log('\n🚀  LEGPRO HRIS — Production Database Seeder\n');

  // 1. Create Default Organization
  console.log('📦  Creating Default Organization...');
  const org = await prisma.organization.upsert({
    where: { subdomain: 'default' },
    update: {},
    create: {
      name:       'LEGPRO Technologies',
      legalName:  'LEGPRO Technologies Private Limited',
      subdomain:  'default',
      domain:     'legpro.com',
      logo:       'https://ui-avatars.com/api/?name=LEGPRO&background=6366f1&color=fff&size=256',
      status:     OrgStatus.ACTIVE,
      plan:       OrgPlan.ENTERPRISE,
      maxEmployees: 10000,
      settings: {
        timezone:   'Asia/Kolkata',
        currency:   'INR',
        dateFormat: 'DD/MM/YYYY',
        workWeek:   ['MON','TUE','WED','THU','FRI'],
        workHours:  { start: '09:00', end: '18:00' },
        payDay:     28,
        fiscalYearStart: 4,
      },
    },
  });
  console.log(`   ✅  Organization: ${org.name} (${org.id})`);

  // 2. Create System Roles
  console.log('🔐  Creating System Roles...');
  const roleDefinitions = [
    { name: 'super_admin',    displayName: 'Super Admin',    isSystem: true },
    { name: 'hr_admin',       displayName: 'HR Admin',       isSystem: true },
    { name: 'manager',        displayName: 'Manager',        isSystem: true },
    { name: 'employee',       displayName: 'Employee',       isSystem: true, isDefault: true },
    { name: 'payroll_admin',  displayName: 'Payroll Admin',  isSystem: true },
    { name: 'it_admin',       displayName: 'IT Admin',       isSystem: true },
  ];

  const roles: Record<string, any> = {};
  for (const r of roleDefinitions) {
    const role = await prisma.orgRole.upsert({
      where: { organizationId_name: { organizationId: org.id, name: r.name } },
      update: {},
      create: { organizationId: org.id, ...r },
    });
    roles[r.name] = role;
  }
  console.log('   ✅  System roles created.');

  // 3. Create System Permissions
  console.log('🔐  Creating System Permissions...');
  const modules = ['employees','attendance','leave','payroll','performance','helpdesk','assets','onboarding','preboarding','mobility','exit','reports'];
  const actions = ['create','read','update','delete','approve','export'];
  const permissionsData: any[] = [];
  
  for (const mod of modules) {
    for (const act of actions) {
      permissionsData.push({
        organizationId: org.id,
        module: mod,
        action: act,
        resource: mod,
        description: `Can ${act} ${mod}`,
      });
    }
  }

  for (const perm of permissionsData) {
    await prisma.permission.upsert({
      where: {
        organizationId_module_action_resource: {
          organizationId: perm.organizationId,
          module: perm.module,
          action: perm.action,
          resource: perm.resource,
        }
      },
      update: {},
      create: perm,
    });
  }
  
  const allPermissions = await prisma.permission.findMany({
    where: { organizationId: org.id },
  });
  
  // Link all permissions to super_admin role
  for (const perm of allPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: roles['super_admin'].id,
          permissionId: perm.id,
        }
      },
      update: {},
      create: {
        roleId: roles['super_admin'].id,
        permissionId: perm.id,
      }
    });
  }
  console.log(`   ✅  ${allPermissions.length} System permissions created and linked to Super Admin.`);

  // 4. Create Initial Administrator Account (No dummy logins)
  console.log('👤  Creating Default Administrator Account...');
  const passwordHash = await bcrypt.hash('Admin@123', 10);
  const adminUser = await prisma.user.upsert({
    where: {
      organizationId_email: {
        organizationId: org.id,
        email: 'admin@legpro.com'
      }
    },
    update: {},
    create: {
      organizationId: org.id,
      email: 'admin@legpro.com',
      passwordHash,
      status: UserStatus.ACTIVE,
      isSuperAdmin: true,
      emailVerified: true,
    },
  });

  // Assign super_admin role to admin user
  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: adminUser.id,
        roleId: roles['super_admin'].id,
      }
    },
    update: {},
    create: {
      organizationId: org.id,
      userId: adminUser.id,
      roleId: roles['super_admin'].id,
    }
  });

  console.log('   ✅  Administrator Account created successfully.');

  // 5. Create Seed Client (Ludo)
  console.log('👤  Creating Seed Client Ludo...');
  const ludoClient = await prisma.client.upsert({
    where: { id: '7a00fca2-8411-4775-9c87-21a41cc43063' },
    update: {},
    create: {
      id: '7a00fca2-8411-4775-9c87-21a41cc43063',
      organizationId: org.id,
      clientName: 'Ludo',
      clientCode: 'LUDO01',
      industry: 'Gaming & Entertainment',
      address: 'Ludo HQ, Mumbai, Maharashtra',
      contactPerson: 'Ludo Admin',
      contactNumber: '+91-9999999999',
      email: 'client@ludo.com',
      gstNumber: '27AABCL1234A1Z5',
      contractStartDate: new Date('2026-01-01'),
      contractEndDate: new Date('2028-12-31'),
      status: 'active',
      units: ['Mumbai Unit', 'Delhi Unit'],
    },
  });

  // 6. Seed Demo Accounts
  console.log('👤  Creating Demo accounts (HR, Manager, Employee, Ludo Client Portal Manager)...');
  const demoUsers = [
    { email: 'hr@legpro.com', pass: 'Hr@123', role: 'hr_admin', superAdmin: false },
    { email: 'manager@legpro.com', pass: 'Manager@123', role: 'manager', superAdmin: false },
    { email: 'employee@legpro.com', pass: 'Employee@123', role: 'employee', superAdmin: false },
    { email: 'client@ludo.com', pass: 'Client@123', role: 'manager', superAdmin: false, clientId: '7a00fca2-8411-4775-9c87-21a41cc43063' },
  ];

  for (const d of demoUsers) {
    const hash = await bcrypt.hash(d.pass, 10);
    const u = await prisma.user.upsert({
      where: { organizationId_email: { organizationId: org.id, email: d.email } },
      update: {
        passwordHash: hash,
        clientId: d.clientId || null,
      },
      create: {
        organizationId: org.id,
        email: d.email,
        passwordHash: hash,
        status: UserStatus.ACTIVE,
        emailVerified: true,
        clientId: d.clientId || null,
      },
    });

    // Link role
    const rId = roles[d.role]?.id;
    if (rId) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: u.id, roleId: rId } },
        update: {},
        create: {
          organizationId: org.id,
          userId: u.id,
          roleId: rId,
        },
      });
    }
  }

  // 7. Seed complete states, districts, and populated places.
  await seedLocations(prisma);

  console.log('\n==================================================');
  console.log('🔑  Initial Setup Login Details:');
  console.log('    Email:    admin@legpro.com');
  console.log('    Password: Admin@123');
  console.log('==================================================\n');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

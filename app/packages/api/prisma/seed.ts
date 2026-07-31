import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { createClient } from '@supabase/supabase-js';

const prisma = new PrismaClient();

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // service role — bypasses RLS
);

async function createSupabaseUser(email: string, password: string) {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw new Error(`Supabase user creation failed for ${email}: ${error.message}`);
  return data.user.id;
}

async function main() {
  console.log('Seeding FinFit database...');

  // 1. Create admin user
  const adminAuthId = await createSupabaseUser('admin@finfit.com', 'Admin@123');
  const admin = await prisma.user.create({
    data: {
      supabaseAuthId: adminAuthId,
      email: 'admin@finfit.com',
      name: 'CEO Admin',
      passwordHash: await bcrypt.hash('Admin@123', 12),
      role: 'ADMIN',
    },
  });

  // 2. Create agent user
  const agentAuthId = await createSupabaseUser('agent@finfit.com', 'Agent@123');
  const agent = await prisma.user.create({
    data: {
      supabaseAuthId: agentAuthId,
      email: 'agent@finfit.com',
      name: 'Rahul Agent',
      passwordHash: await bcrypt.hash('Agent@123', 12),
      role: 'AGENT',
    },
  });

  // 3. Services catalog
  const [taxFiling, gstReg, itr] = await Promise.all([
    prisma.service.create({
      data: { name: 'Tax Filing', description: 'Complete tax filing service', price: 5000 },
    }),
    prisma.service.create({
      data: { name: 'GST Registration', description: 'New GST registration', price: 3000 },
    }),
    prisma.service.create({
      data: { name: 'ITR Filing', description: 'Income tax return filing', price: 2000 },
    }),
  ]);

  // 4. A pending customer stub (no auth account yet)
  const customerStub = await prisma.customer.create({
    data: {
      email: 'client@example.com',
      name: 'Pending Client',
      phone: '+91-9876543210',
      status: 'PENDING',
    },
  });

  // 5. A sample task
  await prisma.task.create({
    data: {
      title: 'Review client documents',
      description: 'Review uploaded ID proofs for Pending Client',
      status: 'PENDING',
      assignedToId: agent.id,
      assignedById: admin.id,
    },
  });

  // 6. Notification for the agent
  await prisma.notification.create({
    data: {
      userId: agent.id,
      title: 'New Task Assigned',
      message: 'You have been assigned: Review client documents',
    },
  });

  console.log('Seed complete.');
  console.log('  Admin: admin@finfit.com / Admin@123');
  console.log('  Agent: agent@finfit.com / Agent@123');
  console.log('  Pending customer: client@example.com');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

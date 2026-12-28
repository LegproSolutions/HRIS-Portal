import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

export class HRDashboardService {
  public async getDashboardData(filters: {
    organizationId: string;
    employeeType?: 'ALL' | 'INTERNAL' | 'EXTERNAL';
    clientId?: string;
    departmentId?: string;
    locationId?: string;
    date?: string;
  }) {
    const { organizationId, employeeType, clientId, departmentId, locationId, date } = filters;
    const targetDate = date ? new Date(date) : new Date();
    
    // Construct base where clause for Employee queries
    const baseEmpWhere: Prisma.EmployeeWhereInput = {
      organizationId,
    };

    if (departmentId && departmentId !== 'all') {
      baseEmpWhere.departmentId = departmentId;
    }
    if (locationId && locationId !== 'all') {
      baseEmpWhere.workLocation = locationId;
    }

    if (employeeType === 'INTERNAL') {
      baseEmpWhere.clientId = null;
    } else if (employeeType === 'EXTERNAL') {
      baseEmpWhere.clientId = { not: null };
      if (clientId) {
        baseEmpWhere.clientId = clientId;
      }
    } else if (employeeType === 'ALL' && clientId) {
      // If ALL is selected but a client is specifically passed? 
      // Usually clientId is only available when EXTERNAL is selected, but just in case:
      baseEmpWhere.clientId = clientId;
    }

    // 1. Workforce Overview
    const totalEmployees = await prisma.employee.count({ where: baseEmpWhere });
    const activeEmployees = await prisma.employee.count({ where: { ...baseEmpWhere, status: 'ACTIVE' } });
    const inactiveEmployees = await prisma.employee.count({ where: { ...baseEmpWhere, status: 'INACTIVE' } });
    const exitedEmployees = await prisma.employee.count({ 
      where: { ...baseEmpWhere, status: { in: ['TERMINATED', 'RESIGNED', 'RETIRED'] } } 
    });

    const startOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
    const newEmployees = await prisma.employee.count({ 
      where: { ...baseEmpWhere, joinDate: { gte: startOfMonth } } 
    });

    const pendingOnboarding = await prisma.candidate.count({
      where: { 
        organizationId,
        status: { in: ['OFFER_ACCEPTED', 'DOCUMENTS_PENDING', 'DOCUMENTS_SUBMITTED', 'BACKGROUND_CHECK'] }
      }
    });

    const employeesOnNotice = await prisma.resignation.count({
      where: { 
        employee: baseEmpWhere,
        status: 'NOTICE_PERIOD',
        lastWorkingDay: { gte: targetDate }
      }
    });

    // 2. Internal vs External Distribution
    const internalCount = await prisma.employee.count({ where: { organizationId, clientId: null } });
    const externalCount = await prisma.employee.count({ where: { organizationId, clientId: { not: null } } });

    // 3. Employees by Client
    const clientDistributionRaw = await prisma.employee.groupBy({
      by: ['clientId'],
      where: { organizationId, clientId: { not: null } },
      _count: { _all: true }
    });

    const clients = await prisma.client.findMany({ where: { organizationId } });
    const employeesByClient = clientDistributionRaw.map(cd => ({
      clientId: cd.clientId,
      clientName: clients.find(c => c.id === cd.clientId)?.clientName || 'Unknown',
      count: cd._count._all
    })).sort((a, b) => b.count - a.count);

    // 4. Today's Attendance (simplified)
    const todayStart = new Date(targetDate.setHours(0,0,0,0));
    const todayEnd = new Date(targetDate.setHours(23,59,59,999));

    const attendanceRaw = await prisma.attendance.groupBy({
      by: ['status'],
      where: {
        employee: baseEmpWhere,
        date: { gte: todayStart, lte: todayEnd }
      },
      _count: { _all: true }
    });

    let present = 0, absent = 0, onLeave = 0, late = 0;
    attendanceRaw.forEach(record => {
      if (['PRESENT', 'HALF_DAY', 'WORK_FROM_HOME', 'ON_DUTY'].includes(record.status)) present += record._count._all;
      if (record.status === 'ABSENT') absent += record._count._all;
      if (['ON_LEAVE', 'SICK_LEAVE', 'CASUAL_LEAVE', 'PAID_LEAVE', 'UNPAID_LEAVE'].includes(record.status)) onLeave += record._count._all;
      if (record.status === 'LATE') late += record._count._all;
    });
    const notMarked = Math.max(0, activeEmployees - (present + absent + onLeave + late));

    
    // Attendance Trend (Last 7 Days)
    const sevenDaysAgo = new Date(targetDate);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const trendRaw = await prisma.attendance.groupBy({
      by: ['date', 'status'],
      where: {
        employee: baseEmpWhere,
        date: { gte: sevenDaysAgo, lte: todayEnd }
      },
      _count: { _all: true }
    });

    const trendMap = new Map<string, { date: string, present: number, absent: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(targetDate);
      d.setDate(d.getDate() - i);
      const ds = d.toISOString().split('T')[0];
      trendMap.set(ds, { date: ds, present: 0, absent: 0 });
    }

    trendRaw.forEach(record => {
      const ds = record.date.toISOString().split('T')[0];
      if (trendMap.has(ds)) {
        const entry = trendMap.get(ds)!;
        if (['PRESENT', 'HALF_DAY', 'WORK_FROM_HOME', 'ON_DUTY'].includes(record.status)) entry.present += record._count._all;
        if (record.status === 'ABSENT') entry.absent += record._count._all;
      }
    });
    const attendanceTrend = Array.from(trendMap.values());

    // 5. Leave Overview
    const pendingLeaves = await prisma.leaveRequest.count({
      where: { employee: baseEmpWhere, status: 'PENDING' }
    });
    
    // Approved today (requested/updated today)
    const approvedTodayLeaves = await prisma.leaveRequest.count({
      where: { employee: baseEmpWhere, status: 'APPROVED', updatedAt: { gte: todayStart, lte: todayEnd } }
    });
    
    const rejectedTodayLeaves = await prisma.leaveRequest.count({
      where: { employee: baseEmpWhere, status: 'REJECTED', updatedAt: { gte: todayStart, lte: todayEnd } }
    });

    const employeesCurrentlyOnLeave = await prisma.leaveRequest.count({
      where: { 
        employee: baseEmpWhere, 
        status: 'APPROVED',
        fromDate: { lte: todayEnd },
        toDate: { gte: todayStart }
      }
    });

    // 6. Action Required
    const profileChanges = await prisma.profileUpdateRequest.count({
      where: { status: 'PENDING', employee: baseEmpWhere }
    });
    const pendingDocs = await prisma.candidate.count({
      where: { status: { in: ['DOCUMENTS_PENDING', 'DOCUMENTS_SUBMITTED'] }, organizationId }
    });
    
    // 7. Onboarding Overview
    const candidates = await prisma.candidate.groupBy({
      by: ['status'],
      where: { organizationId },
      _count: { _all: true }
    });
    
    const onboardingStats = {
      total: 0, offerAccepted: 0, invitationSent: 0, inProgress: 0, completed: 0
    };
    candidates.forEach(c => {
      onboardingStats.total += c._count._all;
      if (c.status === 'OFFER_ACCEPTED') onboardingStats.offerAccepted += c._count._all;
      if (c.status === 'OFFER_SENT') onboardingStats.invitationSent += c._count._all;
      if (['DOCUMENTS_PENDING', 'DOCUMENTS_SUBMITTED', 'BACKGROUND_CHECK'].includes(c.status)) onboardingStats.inProgress += c._count._all;
      if (c.status === 'JOINED') onboardingStats.completed += c._count._all;
    });

    // 8. Recent Employee Requests
    const recentRequests = await prisma.profileUpdateRequest.findMany({
      where: { employee: baseEmpWhere },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        employee: {
          select: { displayName: true, client: { select: { clientName: true } }, clientId: true }
        }
      }
    });

    // 9. Department Distribution
    const deptDistributionRaw = await prisma.employee.groupBy({
      by: ['departmentId'],
      where: baseEmpWhere,
      _count: { _all: true }
    });
    const departments = await prisma.department.findMany({ where: { organizationId } });
    const departmentDistribution = deptDistributionRaw.map(d => ({
      departmentName: departments.find(dept => dept.id === d.departmentId)?.name || 'Unassigned',
      count: d._count._all
    })).sort((a, b) => b.count - a.count);

    // 10. Recent Activity
    const recentActivity = await prisma.auditLog.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        user: { select: { email: true } }
      }
    });

    
    // 12. Payroll Overview
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    const payrolls = await prisma.payroll.findMany({
      where: {
        organizationId: baseEmpWhere.organizationId,
        month: currentMonth,
        year: currentYear
      },
      select: {
        status: true,
        grossEarnings: true,
        netSalary: true
      }
    });
    
    let totalGross = 0;
    let totalNet = 0;
    let processedCount = 0;
    let paidCount = 0;
    let pendingCount = 0;

    payrolls.forEach(p => {
      totalGross += Number(p.grossEarnings || 0);
      totalNet += Number(p.netSalary || 0);
      if (p.status === 'PAID') paidCount++;
      else if (['PROCESSING', 'PROCESSED', 'APPROVED'].includes(p.status)) processedCount++;
      else pendingCount++;
    });

    const payroll = {
      totalGross,
      totalNet,
      processedCount,
      paidCount,
      pendingCount,
      currentMonth: new Date().toLocaleString('default', { month: 'short' }) + ' ' + currentYear
    };

    const notifications = await prisma.notification.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    
    const upcomingHolidays = await prisma.holiday.findMany({
      where: {
        organizationId: baseEmpWhere.organizationId,
        date: { gte: todayStart }
      },
      orderBy: { date: 'asc' },
      take: 4
    });


    // Recent Joiners
    const recentJoiners = await prisma.employee.findMany({
      where: { ...baseEmpWhere, status: 'ACTIVE' },
      orderBy: { joinDate: 'desc' },
      take: 5,
      select: {
        id: true, employeeCode: true, displayName: true, joinDate: true, profilePicture: true,
        department: { select: { name: true } },
        designation: { select: { name: true } }
      }
    });

    // Upcoming Birthdays
    const today = new Date();
    const nextMonth = new Date();
    nextMonth.setDate(today.getDate() + 30);
    
    // Fetch profiles since Prisma can't easily filter by day/month ignoring year
    const profiles = await prisma.employeeProfile.findMany({
      where: { employee: baseEmpWhere, dob: { not: null } },
      include: {
        employee: { select: { id: true, displayName: true, profilePicture: true, department: { select: { name: true } }, designation: { select: { name: true } } } }
      }
    });
    
    const upcomingBirthdays = profiles.filter(p => {
      if (!p.dob) return false;
      const dob = new Date(p.dob);
      dob.setFullYear(today.getFullYear());
      if (dob < today && (today.getTime() - dob.getTime() > 24 * 60 * 60 * 1000)) {
        dob.setFullYear(today.getFullYear() + 1);
      }
      return dob >= today && dob <= nextMonth;
    }).map(p => {
      const bday = new Date(p.dob!);
      bday.setFullYear(today.getFullYear());
      if (bday < today && (today.getTime() - bday.getTime() > 24 * 60 * 60 * 1000)) {
        bday.setFullYear(today.getFullYear() + 1);
      }
      return {
        id: p.employeeId,
        name: p.employee.displayName,
        dob: p.dob,
        profilePicture: p.employee.profilePicture,
        department: p.employee.department?.name,
        designation: p.employee.designation?.name,
        daysToBirthday: Math.floor((bday.getTime() - today.getTime()) / (1000 * 3600 * 24))
      };
    }).sort((a, b) => a.daysToBirthday - b.daysToBirthday).slice(0, 5);

    // Locations & Departments for filters
    const locationsRaw = await prisma.employee.findMany({ where: { organizationId }, select: { workLocation: true }, distinct: ['workLocation'] });
    const locations = locationsRaw.map(l => l.workLocation).filter(Boolean);

    return {
      workforce: {
        total: totalEmployees,
        active: activeEmployees,
        inactive: inactiveEmployees,
        newHires: newEmployees,
        pendingOnboarding,
        onNotice: employeesOnNotice,
        onLeave: employeesCurrentlyOnLeave,
        exited: exitedEmployees
      },
      distribution: {
        internal: internalCount,
        external: externalCount
      },
      clientsList: clients.map(c => ({ id: c.id, name: c.clientName })),
      employeesByClient,
      attendance: {
        present, absent, onLeave, late, notMarked,
        trend: attendanceTrend
      },
      leave: {
        pending: pendingLeaves,
        approvedToday: approvedTodayLeaves,
        rejectedToday: rejectedTodayLeaves,
        currentlyOnLeave: employeesCurrentlyOnLeave
      },
      actionRequired: {
        profileChanges,
        pendingDocs,
        leaveApprovals: pendingLeaves
      },
      onboarding: onboardingStats,
      recentRequests: recentRequests.map(r => ({
        id: r.id,
        employeeName: r.employee.displayName,
        clientName: r.employee.client?.clientName || 'N/A',
        isInternal: !r.employee.clientId,
        type: r.requestType,
        status: r.status,
        date: r.createdAt
      })),
      departmentDistribution,
      recentActivity: recentActivity.map(a => ({
        id: a.id,
        action: a.action,
        user: a.user?.email || 'System',
        date: a.createdAt,
        details: a.details
      })),
      notifications: notifications.map(n => ({ id: n.id, title: n.title, message: n.message, date: n.createdAt })),
upcomingHolidays, recentJoiners, upcomingBirthdays, locations,
      payroll
    };
  }
}

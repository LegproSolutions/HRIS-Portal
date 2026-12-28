import { prisma } from '../config/prisma';

export class EmployeeDashboardService {
  public async getDashboardData(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { employee: true }
    });

    if (!user || !user.employee) {
      throw new Error('Employee profile not found');
    }

    const employeeId = user.employee.id;
    const organizationId = user.organizationId;

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        department: true,
        designation: true,
        client: true,
        manager: true,
      }
    });

    const currentDate = new Date();
    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    
    const attendance = await prisma.attendance.findMany({
      where: {
        employeeId,
        date: { gte: startOfMonth }
      },
      orderBy: { date: 'asc' }
    });

    const leaveBalances = await prisma.leaveBalance.findMany({
      where: { employeeId, year: currentDate.getFullYear() },
      include: { leaveType: true }
    });

    const latestPayroll = await prisma.payroll.findFirst({
      where: { employeeId, status: 'PROCESSED' },
      orderBy: { createdAt: 'desc' }
    });

    const documents = await prisma.employeeDocument.findMany({
      where: { employeeId, deletedAt: null }
    });

    const profileRequests = await prisma.profileUpdateRequest.findMany({
      where: { employeeId, status: 'PENDING' }
    });

    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    const leaveRequests = await prisma.leaveRequest.findMany({
      where: { employeeId },
      include: { leaveType: true },
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    const tickets = await prisma.ticket.findMany({
      where: { employeeId },
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    const joiningLetter = await prisma.joiningLetterRecord.findFirst({
      where: { employeeId }
    });

    const offerLetter = await prisma.offerLetterRecord.findFirst({
      where: { candidateEmail: employee?.email }
    });

    return {
      employee,
      attendance,
      leaveBalances,
      latestPayroll,
      joiningLetter,
      offerLetter,
      documents,
      profileRequests,
      notifications,
      leaveRequests,
      tickets
    };
  }
}

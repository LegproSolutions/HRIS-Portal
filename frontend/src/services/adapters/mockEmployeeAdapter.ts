import type { EmployeeInvitationResult, IEmployeeAdapter } from './types';
import type { Employee, CreateEmployeePayload } from '../../types/employee';
import { api } from '../api';

export class MockEmployeeAdapter implements IEmployeeAdapter {
  async list(params?: { clientId?: string; status?: string; search?: string; limit?: number }): Promise<Employee[]> {
    const res = await api.get('/employees', { params: { limit: 10000, ...params } });
    const data = res.data.data;
    const employees = data.employees || [];
    return employees.map((emp: any) => this.mapToFrontendEmployee(emp));
  }

  async get(id: string): Promise<Employee> {
    const res = await api.get(`/employees/${id}`);
    return this.mapToFrontendEmployee(res.data.data);
  }

  async getMyProfile(): Promise<any> {
    const res = await api.get('/employees/my-profile');
    return res.data.data;
  }

  async create(payload: CreateEmployeePayload & { clientId?: string; customFields?: Record<string, any> }): Promise<Employee> {
    const address = payload.customFields?.address || {};
    const resolvedSalary = payload.customFields?.salary ? Number(payload.customFields.salary) : payload.salary;
    const backendData = {
      employeeCode: payload.employeeCode || (payload as any).employee_code || undefined,
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
      phone: payload.phone,
      joinDate: new Date(payload.joinDate),
      status: 'ACTIVE',
      employmentType: payload.employmentType ? payload.employmentType.replace('-', '_').toUpperCase() : 'FULL_TIME',
      currentSalary: resolvedSalary,
      gender: payload.gender ? payload.gender.toUpperCase() : 'MALE',
      dob: payload.dob ? new Date(payload.dob) : null,
      skills: [],
      clientId: payload.clientId,
      departmentId: payload.departmentId,
      designationId: payload.designationId,
      managerId: payload.managerId,
      workLocation: payload.location || payload.workLocation || address.city || '',
      // Address details mapping for backend EmployeeProfile creation
      currentAddress: address.current || '',
      permanentAddress: address.permanent || '',
      city: address.city || '',
      state: address.state || '',
      district: address.district || '',
      country: address.country || 'India',
      pincode: address.pincode || '',
      sameAsCurrent: !!payload.customFields?.sameAsCurrent,
      permanentCity: address.permanentCity || '',
      permanentState: address.permanentState || '',
      permanentDistrict: address.permanentDistrict || '',
    };
    const res = await api.post('/employees', { ...backendData, customFields: payload.customFields });
    return this.mapToFrontendEmployee(res.data.data);
  }

  async update(id: string, payload: Partial<Employee>): Promise<Employee> {
    const address = payload.customFields?.address || {};
    const resolvedSalary = payload.customFields?.salary ? Number(payload.customFields.salary) : (payload.salary ? Number(payload.salary) : undefined);
    const backendData = {
      ...payload,
      profilePicture: (payload as any).profilePicture || payload.avatar || undefined,
      currentSalary: resolvedSalary,
      ...(payload.employmentType ? { employmentType: payload.employmentType.replace('-', '_').toUpperCase() } : {}),
      ...(payload.gender ? { gender: payload.gender.toUpperCase() } : {}),
      ...(payload.status ? { status: payload.status.toUpperCase() } : {}),
      ...(address.current !== undefined ? {
        currentAddress: address.current,
        permanentAddress: address.permanent,
        city: address.city,
        state: address.state,
        district: address.district,
        country: address.country,
        pincode: address.pincode,
        permanentCity: address.permanentCity,
        permanentState: address.permanentState,
        permanentDistrict: address.permanentDistrict,
      } : {}),
      ...(payload.customFields?.sameAsCurrent !== undefined ? {
        sameAsCurrent: !!payload.customFields.sameAsCurrent,
      } : {}),
    };
    const res = await api.put(`/employees/${id}`, backendData);
    return this.mapToFrontendEmployee(res.data.data);
  }

  async delete(id: string): Promise<void> {
    await api.delete(`/employees/${id}`);
  }

  async submitForApproval(id: string): Promise<EmployeeInvitationResult> {
    const res = await api.put(`/employees/${id}`, { status: 'PROBATION' });
    const data = res.data.data;
    return {
      employee: this.mapToFrontendEmployee(data),
      invitationEmailSent: data.invitationEmailSent === true,
      invitationError: data.invitationError,
      invitationTrackingError: data.invitationTrackingError,
      invitationAlreadySent: data.invitationAlreadySent === true,
    };
  }

  async approve(id: string): Promise<Employee> {
    const res = await api.put(`/employees/${id}`, { status: 'ACTIVE' });
    return this.mapToFrontendEmployee(res.data.data);
  }

  async reject(id: string, reason: string): Promise<Employee> {
    const res = await api.put(`/employees/${id}`, { status: 'TERMINATED' });
    return this.mapToFrontendEmployee(res.data.data);
  }

  private mapToFrontendEmployee(emp: any): Employee {
    const fatherName = emp.profile?.fatherName || emp.fatherName || emp.customFields?.fatherName || '';

    return {
      id: emp.id,
      employeeId: emp.employeeCode || emp.employeeId || '',
      hrisEmployeeCode: emp.hrisEmployeeCode || '',
      firstName: emp.firstName,
      lastName: emp.lastName,
      fullName: emp.fullName || `${emp.firstName} ${emp.lastName}`,
      fatherName,
      email: emp.email,
      phone: emp.phone || '',
      avatar: emp.profilePicture || emp.photoUrl || emp.avatar || undefined,
      department: emp.department?.name || '',
      designation: emp.designation?.name || '',
      role: 'employee',
      bankName: emp.bankAccounts?.[0]?.bankName || undefined,
      bankAccountNumber: emp.bankAccounts?.[0]?.accountNumber || undefined,
      bankIfscCode: emp.bankAccounts?.[0]?.ifscCode || undefined,
      bankAccountHolderName: emp.bankAccounts?.[0]?.accountHolderName || undefined,
      joinDate: emp.joinDate ? new Date(emp.joinDate).toISOString().split('T')[0] : '',
      status: emp.status ? emp.status.toLowerCase() : 'active',
      employmentType: emp.employmentType ? emp.employmentType.toLowerCase() : 'full-time',
      location: emp.workLocation || '',
      salary: emp.currentSalary ? Number(emp.currentSalary) : 0,
      gender: (emp.gender || emp.profile?.gender) ? (emp.gender || emp.profile?.gender).toLowerCase() : 'male',
      dob: (emp.dob || emp.profile?.dob) ? new Date(emp.dob || emp.profile?.dob).toISOString().split('T')[0] : '',
      skills: emp.skills || [],
      clientId: emp.clientId || undefined,
      client: emp.client?.clientName || undefined,
      unit: emp.workLocation || emp.unit || undefined,
      attendanceSource: emp.attendanceSource || 'INTERNAL',
      customFields: {
        ...(emp.customFields || {}),
        fatherName,
        bank: emp.bankAccounts && emp.bankAccounts.length > 0 ? { bankName: emp.bankAccounts[0].bankName, accountNumber: emp.bankAccounts[0].accountNumber, accountHolderName: emp.bankAccounts[0].accountHolderName, ifsc: emp.bankAccounts[0].ifscCode } : null,
        sameAsCurrent: emp.profile?.sameAsCurrent || emp.sameAsCurrent || false,
        address: {
          current: emp.profile?.currentAddress || emp.currentAddress || '',
          permanent: emp.profile?.permanentAddress || emp.permanentAddress || '',
          city: emp.profile?.city || emp.city || '',
          state: emp.profile?.state || emp.state || '',
          district: emp.profile?.district || emp.district || '',
          country: emp.profile?.country || emp.country || 'India',
          pincode: emp.profile?.pincode || emp.pincode || '',
          permanentCity: emp.profile?.permanentCity || emp.permanentCity || '',
          permanentState: emp.profile?.permanentState || emp.permanentState || '',
          permanentDistrict: emp.profile?.permanentDistrict || emp.permanentDistrict || '',
        }
      },
      documents: emp.documents || [],
    };
  }
}

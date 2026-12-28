const { EmployeeService } = require('./src/services/employee.service');

async function main() {
  const service = new EmployeeService();
  const payload = {
    firstName: 'Rahul',
    lastName: 'Sharma',
    email: 'np414873@gmail.com',
    phone: '7555555555',
    joinDate: '2026-07-16',
    employmentType: 'full-time',
    scheme: 'B.Voc / D.Voc',
    enrollmentId: '777',
    pfEnabled: true,
    esicEnabled: true,
    salary: 0,
    gender: 'male',
    dob: '1999-01-01',
    location: 'Greater Noida',
    client: 'CNH Industrial India Pvt. Ltd.',
    clientId: '47a09298-4343-4b47-b507-5aa84db37eae',
    unit: 'Greater Noida',
    attendanceSource: 'CLIENT_UPLOAD',
    currentAddress: 'Greater Noida',
    permanentAddress: 'Greater Noida',
    city: 'Greater Noida',
    state: 'Uttar Pradesh',
    country: 'India',
    pincode: '201306',
  };

  try {
    const res = await service.createEmployee(payload);
    console.log('Employee created successfully in test:', res);
  } catch (err) {
    console.error('Error during test employee creation:', err);
  }
}

main().catch(console.error);

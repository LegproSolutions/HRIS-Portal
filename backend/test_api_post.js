const axios = require('axios');

async function main() {
  const payload = {
    employeeCode: 'CNH707-0001',
    firstName: 'Rahul',
    lastName: 'Sharma',
    email: 'np414873@gmail.com',
    phone: '7555555555',
    joinDate: '2026-07-16',
    status: 'ACTIVE',
    employmentType: 'FULL_TIME',
    workLocation: 'Greater Noida',
    currentSalary: 0,
    gender: 'MALE',
    dob: '1999-01-01',
    skills: [],
    clientId: '47a09298-4343-4b47-b507-5aa84db37eae',
    currentAddress: 'Greater Noida',
    permanentAddress: 'Greater Noida',
    city: 'Greater Noida',
    state: 'Uttar Pradesh',
    district: 'Greater Noida',
    country: 'India',
    pincode: '201306',
    sameAsCurrent: true,
    permanentCity: 'Greater Noida',
    permanentState: 'Uttar Pradesh',
    permanentDistrict: 'Greater Noida'
  };

  try {
    const res = await axios.post('http://localhost:5000/api/employees', payload, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    console.log('API call succeeded:', res.data);
  } catch (err) {
    if (err.response) {
      console.log('API call failed status:', err.response.status);
      console.log('API call failed response data:', err.response.data);
    } else {
      console.error(err);
    }
  }
}

main().catch(console.error);
